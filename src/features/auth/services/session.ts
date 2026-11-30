import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
  type UserCredential,
} from 'firebase/auth';
import { Platform } from 'react-native';

import { getFirebaseSetupMessage, isFirebaseConfigured, isGoogleConfigured } from '@/config/env';
import { getFirebaseAuth } from '@/services/firebase';

import { isRecentSignIn, resolveSignInMethod, type SignInMethod } from '../lib/accountDeletion';
import { mapFirebaseError } from '../mapFirebaseError';

export type AuthCredentials = {
  email: string;
  password: string;
};

/** Codes that must not reveal whether an e-mail is registered (password reset). */
const PASSWORD_RESET_ENUMERATION_CODES = new Set(['auth/user-not-found', 'auth/invalid-email']);

function assertFirebaseReady(): void {
  if (!isFirebaseConfigured()) {
    throw new Error(getFirebaseSetupMessage());
  }
}

async function withMappedFirebaseError<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw new Error(mapFirebaseError(error));
  }
}

export async function signInWithEmail({
  email,
  password,
}: AuthCredentials): Promise<UserCredential> {
  assertFirebaseReady();
  return withMappedFirebaseError(() =>
    signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password)
  );
}

export async function registerWithEmail({
  email,
  password,
}: AuthCredentials): Promise<UserCredential> {
  assertFirebaseReady();
  // Never send password anywhere except Firebase Auth SDK.
  return withMappedFirebaseError(() =>
    createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password)
  );
}

export async function signOut(): Promise<void> {
  if (!isFirebaseConfigured()) {
    return;
  }
  await firebaseSignOut(getFirebaseAuth());
}

/**
 * Sends Firebase password-reset e-mail.
 * Never reveals whether the address is registered (enumeration-safe UX).
 */
export async function requestPasswordReset(email: string): Promise<void> {
  assertFirebaseReady();
  const normalized = email.trim();

  try {
    await sendPasswordResetEmail(getFirebaseAuth(), normalized);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';

    if (PASSWORD_RESET_ENUMERATION_CODES.has(code) || code.includes('user-not-found')) {
      return;
    }

    throw new Error(mapFirebaseError(error));
  }
}

export async function getIdToken(user: FirebaseUser, forceRefresh = false): Promise<string> {
  return user.getIdToken(forceRefresh);
}

/**
 * Completes Google → Firebase credential exchange.
 * Requires a Google OAuth `id_token` (AuthSession or native Google Sign-In).
 */
export async function signInWithGoogleIdToken(idToken: string): Promise<UserCredential> {
  assertFirebaseReady();
  if (!isGoogleConfigured()) {
    throw new Error(
      'Google Sign-In não configurado. Defina EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no .env.'
    );
  }

  return withMappedFirebaseError(() => {
    const credential = GoogleAuthProvider.credential(idToken);
    return signInWithCredential(getFirebaseAuth(), credential);
  });
}

/** Provider used to re-authenticate the current user (account deletion, ATP-53). */
export function getCurrentSignInMethod(user: FirebaseUser | null): SignInMethod {
  return resolveSignInMethod(user?.providerData.map((info) => info.providerId) ?? []);
}

/**
 * Whether Firebase will still accept a sensitive operation without re-authentication.
 * Forces a token refresh so `auth_time` reflects the latest (re)authentication.
 */
export async function hasRecentSignIn(user: FirebaseUser): Promise<boolean> {
  try {
    const result = await user.getIdTokenResult(true);
    const authTimeMs = Date.parse(result.authTime);
    return isRecentSignIn(Number.isNaN(authTimeMs) ? null : authTimeMs, Date.now());
  } catch {
    return false;
  }
}

/** Re-authenticates with the current password. The password only goes to the Firebase SDK. */
export async function reauthenticateWithPassword(user: FirebaseUser, password: string) {
  assertFirebaseReady();
  if (!user.email) {
    throw new Error('Conta sem e-mail: não é possível confirmar a senha.');
  }
  const credential = EmailAuthProvider.credential(user.email, password);
  return withMappedFirebaseError(() => reauthenticateWithCredential(user, credential));
}

/** Re-authenticates with a fresh Google OAuth `id_token` (same account only). */
export async function reauthenticateWithGoogleIdToken(user: FirebaseUser, idToken: string) {
  assertFirebaseReady();
  if (!isGoogleConfigured()) {
    throw new Error(
      'Google Sign-In não configurado. Defina EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no .env.'
    );
  }
  const credential = GoogleAuthProvider.credential(idToken);
  return withMappedFirebaseError(() => reauthenticateWithCredential(user, credential));
}

/** Removes the Firebase identity. Raw Firebase errors are kept so callers can inspect the code. */
export async function deleteFirebaseIdentity(user: FirebaseUser): Promise<void> {
  assertFirebaseReady();
  await deleteUser(user);
}

export function getGooglePlatformHint(): string {
  if (Platform.OS === 'web') {
    return 'No web, o fluxo OAuth do Google usa o client ID web do Firebase/Google Cloud.';
  }
  return 'No iOS/Android, o login Google via AuthSession funciona melhor em development build (scheme do app). Expo Go tem limitações de redirect OAuth.';
}
