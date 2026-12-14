import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';

import { getFirebaseSetupMessage, isFirebaseConfigured } from '@/config/env';
import { ApiError, cancelPendingApiRequests } from '@/services/api/client';
import { deleteCurrentUser, updateCurrentUser } from '@/services/api/users';
import { getFirebaseAuth } from '@/services/firebase';
import {
  clearLocalPushDeviceRegistration,
  unregisterLocalPushDeviceOnLogout,
} from '@/services/pushDeviceLocal';

import {
  AccountDeletionError,
  isRequiresRecentLoginError,
  type SignInMethod,
} from './lib/accountDeletion';
import type { AppRole } from './lib/appRole';
import {
  clearPendingRoleSelection,
  hasPendingRoleSelection,
  markPendingRoleSelection,
} from './lib/pendingRoleSelection';
import { mapFirebaseError } from './mapFirebaseError';
import { bootstrapUserProfile } from './services/bootstrapProfile';
import {
  deleteFirebaseIdentity,
  getCurrentSignInMethod,
  getIdToken,
  hasRecentSignIn as checkRecentSignIn,
  reauthenticateWithGoogleIdToken,
  reauthenticateWithPassword,
  registerWithEmail,
  signInWithEmail,
  signInWithGoogleIdToken,
  signOut as authSignOut,
  type AuthCredentials,
} from './services/session';
import { useSessionStore, type ProfileStatus } from './store/sessionStore';
import type { User } from './types/user';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured';

type AuthContextValue = {
  /** Firebase session cycle (independent of profile bootstrap). */
  status: AuthStatus;
  firebaseUser: FirebaseUser | null;
  /** Form / auth-action errors (not profile bootstrap errors). */
  error: string | null;
  /** Profile slice — also available via `useSessionStore`. */
  profile: User | null;
  profileStatus: ProfileStatus;
  profileError: string | null;
  isMockProfile: boolean;
  /** First-time role picker after signup / Google first entry (ATP-58). */
  pendingRoleSelection: boolean;
  selectedVehicleId: string | null;
  /** Provider that re-authenticates the current user (account deletion). */
  signInMethod: SignInMethod;
  signIn: (credentials: AuthCredentials) => Promise<void>;
  register: (credentials: AuthCredentials) => Promise<void>;
  signInWithGoogleToken: (idToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  /**
   * Confirms owner vs mechanic after first entry, persists via API when not mock,
   * and clears the pending-role gate (ATP-58).
   */
  confirmAppRole: (role: AppRole) => Promise<void>;
  /** `true` when Firebase still accepts account deletion without re-authentication. */
  hasRecentSignIn: () => Promise<boolean>;
  reauthenticateWithPassword: (password: string) => Promise<void>;
  reauthenticateWithGoogleToken: (idToken: string) => Promise<void>;
  /**
   * Deletes the account: API data first, then the Firebase identity (ATP-53).
   * Throws `AccountDeletionError`; on success the session is cleared and the gate shows login.
   */
  deleteAccount: () => Promise<void>;
  getAccessToken: (forceRefresh?: boolean) => Promise<string | null>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadSessionProfile(firebaseUser: FirebaseUser): Promise<void> {
  const identityKey = firebaseUser.uid;
  const requestId = useSessionStore.getState().beginProfileLoad(identityKey);

  try {
    const idToken = await getIdToken(firebaseUser);
    const bootstrapped = await bootstrapUserProfile(firebaseUser, idToken);

    let pending = false;
    if (!bootstrapped.mocked) {
      if (bootstrapped.created) {
        await markPendingRoleSelection(identityKey);
        pending = true;
      } else {
        pending = await hasPendingRoleSelection(identityKey);
      }
    }

    useSessionStore
      .getState()
      .setProfileReady(requestId, identityKey, bootstrapped.profile, bootstrapped.mocked, {
        pendingRoleSelection: pending,
      });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao sincronizar perfil';
    useSessionStore.getState().setProfileError(requestId, identityKey, message);
    // Policy (ATP-3): profile sync failure does NOT revoke Firebase authentication.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() =>
    isFirebaseConfigured() ? 'loading' : 'unconfigured'
  );
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const profile = useSessionStore((s) => s.profile);
  const profileStatus = useSessionStore((s) => s.profileStatus);
  const profileError = useSessionStore((s) => s.profileError);
  const isMockProfile = useSessionStore((s) => s.isMockProfile);
  const pendingRoleSelection = useSessionStore((s) => s.pendingRoleSelection);
  const selectedVehicleId = useSessionStore((s) => s.selectedVehicleId);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      return;
    }

    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), async (user) => {
      setError(null);

      if (!user) {
        cancelPendingApiRequests();
        useSessionStore.getState().clearSessionClientState();
        setFirebaseUser(null);
        setStatus('unauthenticated');
        return;
      }

      const previousIdentity = useSessionStore.getState().identityKey;
      if (previousIdentity && previousIdentity !== user.uid) {
        cancelPendingApiRequests();
        useSessionStore.getState().clearSessionClientState();
      }

      setFirebaseUser(user);
      setStatus('authenticated');
      await loadSessionProfile(user);
    });

    return unsubscribe;
  }, []);

  // Detect role changes made on another device when the app returns to foreground (ATP-58).
  const appState = useRef(AppState.currentState);
  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      const wasBackground = appState.current === 'background' || appState.current === 'inactive';
      appState.current = next;
      if (!wasBackground || next !== 'active') {
        return;
      }
      const user = isFirebaseConfigured() ? getFirebaseAuth().currentUser : null;
      const { profileStatus, pendingRoleSelection } = useSessionStore.getState();
      if (!user || profileStatus !== 'ready' || pendingRoleSelection) {
        return;
      }
      void loadSessionProfile(user);
    };

    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, []);

  const completeAuth = useCallback(async (credentialUser: FirebaseUser) => {
    const previousIdentity = useSessionStore.getState().identityKey;
    if (previousIdentity && previousIdentity !== credentialUser.uid) {
      cancelPendingApiRequests();
      useSessionStore.getState().clearSessionClientState();
    }

    setFirebaseUser(credentialUser);
    setStatus('authenticated');
    await loadSessionProfile(credentialUser);
  }, []);

  const signIn = useCallback(
    async (credentials: AuthCredentials) => {
      setError(null);
      if (!isFirebaseConfigured()) {
        throw new Error(getFirebaseSetupMessage());
      }
      try {
        const result = await signInWithEmail(credentials);
        await completeAuth(result.user);
      } catch (err) {
        const message = mapFirebaseError(err);
        setError(message);
        throw new Error(message);
      }
    },
    [completeAuth]
  );

  const register = useCallback(
    async (credentials: AuthCredentials) => {
      setError(null);
      if (!isFirebaseConfigured()) {
        throw new Error(getFirebaseSetupMessage());
      }
      try {
        const result = await registerWithEmail(credentials);
        await completeAuth(result.user);
      } catch (err) {
        const message = mapFirebaseError(err);
        setError(message);
        throw new Error(message);
      }
    },
    [completeAuth]
  );

  const signInWithGoogleToken = useCallback(
    async (idToken: string) => {
      setError(null);
      if (!isFirebaseConfigured()) {
        throw new Error(getFirebaseSetupMessage());
      }
      try {
        const result = await signInWithGoogleIdToken(idToken);
        await completeAuth(result.user);
      } catch (err) {
        const message = mapFirebaseError(err);
        setError(message);
        throw new Error(message);
      }
    },
    [completeAuth]
  );

  const signOut = useCallback(async () => {
    setError(null);
    // Unregister push before cancelling requests / dropping the Firebase session (ATP-67).
    try {
      const idToken = firebaseUser ? await getIdToken(firebaseUser, false) : null;
      await unregisterLocalPushDeviceOnLogout({ idToken });
    } catch {
      // Logout must proceed even if device unregister fails.
    }
    cancelPendingApiRequests();
    useSessionStore.getState().clearSessionClientState();
    await authSignOut();
    setFirebaseUser(null);
    setStatus('unauthenticated');
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    useSessionStore.getState().invalidateProfile();
    await loadSessionProfile(firebaseUser);
  }, [firebaseUser]);

  const confirmAppRole = useCallback(async (role: AppRole) => {
    const state = useSessionStore.getState();
    const current = state.profile;
    const uid = state.identityKey;
    if (!current || !uid) {
      throw new Error('Perfil indisponível. Tente novamente.');
    }

    const isMechanic = role === 'mechanic';

    if (!state.isMockProfile && current.isMechanic !== isMechanic) {
      const updated = await updateCurrentUser(current.id, { isMechanic });
      useSessionStore.getState().applyProfileUpdate(uid, {
        isMechanic: Boolean(updated.isMechanic),
        updatedAt:
          typeof updated.updatedAt === 'string'
            ? updated.updatedAt
            : new Date(updated.updatedAt).toISOString(),
      });
    } else {
      useSessionStore.getState().applyProfileUpdate(uid, { isMechanic });
    }

    await clearPendingRoleSelection(uid);
    useSessionStore.getState().setPendingRoleSelection(false);
  }, []);

  const hasRecentSignIn = useCallback(async () => {
    if (!firebaseUser) return false;
    return checkRecentSignIn(firebaseUser);
  }, [firebaseUser]);

  const reauthenticateWithPasswordAction = useCallback(
    async (password: string) => {
      if (!firebaseUser) {
        throw new Error('Sessão encerrada. Entre novamente.');
      }
      await reauthenticateWithPassword(firebaseUser, password);
    },
    [firebaseUser]
  );

  const reauthenticateWithGoogleToken = useCallback(
    async (idToken: string) => {
      if (!firebaseUser) {
        throw new Error('Sessão encerrada. Entre novamente.');
      }
      await reauthenticateWithGoogleIdToken(firebaseUser, idToken);
    },
    [firebaseUser]
  );

  const deleteAccount = useCallback(async () => {
    setError(null);

    const user = isFirebaseConfigured() ? getFirebaseAuth().currentUser : null;
    if (!user) {
      throw new AccountDeletionError('NO_SESSION', 'Sessão encerrada. Entre novamente.');
    }

    // 1. Recent sign-in first: Firebase would refuse step 3 after the API data was already gone.
    if (!(await checkRecentSignIn(user))) {
      throw new AccountDeletionError(
        'REAUTH_REQUIRED',
        'Por segurança, confirme sua identidade novamente para excluir a conta.'
      );
    }

    // 2. API data (physical delete + cascade). 404 means it was already deleted (retry-safe).
    const { profile: currentProfile, isMockProfile: isMock } = useSessionStore.getState();
    if (!isMock) {
      if (!currentProfile) {
        throw new AccountDeletionError(
          'PROFILE_UNAVAILABLE',
          'Não foi possível carregar seu perfil. Atualize o perfil e tente novamente.'
        );
      }
      try {
        await deleteCurrentUser(currentProfile.id);
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) {
          throw new AccountDeletionError(
            'API_FAILED',
            err instanceof Error
              ? err.message
              : 'Não foi possível excluir seus dados. Nada foi alterado.'
          );
        }
      }
    }

    // 3. Firebase identity. From here on the API data is gone: a failure is a partial failure.
    try {
      await deleteFirebaseIdentity(user);
    } catch (err) {
      if (isRequiresRecentLoginError(err)) {
        throw new AccountDeletionError(
          'REAUTH_REQUIRED',
          'Seus dados foram excluídos, mas é preciso confirmar sua identidade para remover o acesso.',
          true
        );
      }
      throw new AccountDeletionError(
        'FIREBASE_FAILED',
        `Seus dados foram excluídos, mas não foi possível remover o acesso: ${mapFirebaseError(err)}`,
        true
      );
    }

    // Success: no residual data, no usable token (the Firebase user no longer exists).
    // Devices are CASCADE-deleted on the API; clear the local registration cache.
    await clearLocalPushDeviceRegistration().catch(() => undefined);
    cancelPendingApiRequests();
    useSessionStore.getState().clearSessionClientState();
    setFirebaseUser(null);
    setStatus('unauthenticated');
  }, []);

  const getAccessToken = useCallback(
    async (forceRefresh = false) => {
      if (!firebaseUser) return null;
      return getIdToken(firebaseUser, forceRefresh);
    },
    [firebaseUser]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      firebaseUser,
      error,
      profile,
      profileStatus,
      profileError,
      isMockProfile,
      pendingRoleSelection,
      selectedVehicleId,
      signInMethod: getCurrentSignInMethod(firebaseUser),
      signIn,
      register,
      signInWithGoogleToken,
      signOut,
      refreshProfile,
      confirmAppRole,
      hasRecentSignIn,
      reauthenticateWithPassword: reauthenticateWithPasswordAction,
      reauthenticateWithGoogleToken,
      deleteAccount,
      getAccessToken,
      clearError: () => setError(null),
    }),
    [
      status,
      firebaseUser,
      error,
      profile,
      profileStatus,
      profileError,
      isMockProfile,
      pendingRoleSelection,
      selectedVehicleId,
      signIn,
      register,
      signInWithGoogleToken,
      signOut,
      refreshProfile,
      confirmAppRole,
      hasRecentSignIn,
      reauthenticateWithPasswordAction,
      reauthenticateWithGoogleToken,
      deleteAccount,
      getAccessToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
