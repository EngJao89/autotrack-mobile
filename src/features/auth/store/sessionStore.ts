import { create } from 'zustand';

import type { User } from '../types/user';

/**
 * Shared client state for the authenticated session (ATP-3 PoC / ATP-58).
 *
 * Owns: profile bootstrap status, last profile snapshot, selected vehicle id,
 * pending first-time role selection.
 * Does NOT own: Firebase Auth cycle, passwords, or tokens (those stay in AuthProvider / getIdToken).
 * Does NOT persist: private data is memory-only and cleared on logout / identity change
 * (except the AsyncStorage pending-role flag, managed outside this store).
 */

export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'error';

type SessionClientState = {
  /** Firebase uid of the session this slice belongs to. */
  identityKey: string | null;
  profileStatus: ProfileStatus;
  profile: User | null;
  profileError: string | null;
  isMockProfile: boolean;
  /**
   * First-time signup / Google first entry must pick owner vs mechanic (ATP-58).
   * Cleared after confirmation; also cleared on logout.
   */
  pendingRoleSelection: boolean;
  /** Placeholder for domain selection — must clear on logout / identity switch. */
  selectedVehicleId: string | null;
  /** Bumps on every load/clear so stale async results are ignored. */
  profileRequestId: number;

  beginProfileLoad: (identityKey: string) => number;
  setProfileReady: (
    requestId: number,
    identityKey: string,
    profile: User,
    isMock: boolean,
    options?: { pendingRoleSelection?: boolean }
  ) => void;
  setProfileError: (requestId: number, identityKey: string, message: string) => void;
  invalidateProfile: () => void;
  /** Merges fields returned by a successful profile mutation into the cached profile (ATP-51). */
  applyProfileUpdate: (identityKey: string, changes: Partial<User>) => void;
  setPendingRoleSelection: (pending: boolean) => void;
  setSelectedVehicleId: (vehicleId: string | null) => void;
  clearSessionClientState: () => void;
};

function createIdleSlice(
  profileRequestId: number
): Omit<
  SessionClientState,
  | 'beginProfileLoad'
  | 'setProfileReady'
  | 'setProfileError'
  | 'invalidateProfile'
  | 'applyProfileUpdate'
  | 'setPendingRoleSelection'
  | 'setSelectedVehicleId'
  | 'clearSessionClientState'
> {
  return {
    identityKey: null,
    profileStatus: 'idle',
    profile: null,
    profileError: null,
    isMockProfile: false,
    pendingRoleSelection: false,
    selectedVehicleId: null,
    profileRequestId,
  };
}

export const useSessionStore = create<SessionClientState>((set, get) => ({
  ...createIdleSlice(0),

  beginProfileLoad: (identityKey) => {
    const prev = get();
    const sameIdentity = prev.identityKey === identityKey;
    const requestId = prev.profileRequestId + 1;

    set({
      identityKey,
      profileRequestId: requestId,
      profileStatus: 'loading',
      profileError: null,
      profile: sameIdentity ? prev.profile : null,
      isMockProfile: sameIdentity ? prev.isMockProfile : false,
      pendingRoleSelection: sameIdentity ? prev.pendingRoleSelection : false,
      selectedVehicleId: sameIdentity ? prev.selectedVehicleId : null,
    });

    return requestId;
  },

  setProfileReady: (requestId, identityKey, profile, isMock, options) => {
    const state = get();
    if (requestId !== state.profileRequestId || state.identityKey !== identityKey) {
      return;
    }
    set({
      profileStatus: 'ready',
      profile,
      isMockProfile: isMock,
      profileError: null,
      pendingRoleSelection:
        options?.pendingRoleSelection !== undefined
          ? options.pendingRoleSelection
          : state.pendingRoleSelection,
    });
  },

  setProfileError: (requestId, identityKey, message) => {
    const state = get();
    if (requestId !== state.profileRequestId || state.identityKey !== identityKey) {
      return;
    }
    set({
      profileStatus: 'error',
      profile: null,
      isMockProfile: false,
      profileError: message,
      pendingRoleSelection: false,
    });
  },

  invalidateProfile: () => {
    const { identityKey, profileRequestId, pendingRoleSelection } = get();
    if (!identityKey) {
      return;
    }
    set({
      profileStatus: 'idle',
      profile: null,
      isMockProfile: false,
      profileError: null,
      profileRequestId: profileRequestId + 1,
      pendingRoleSelection,
    });
  },

  applyProfileUpdate: (identityKey, changes) => {
    const state = get();
    // Only the profile of the current identity, and only when it is loaded. Otherwise ignore.
    if (state.identityKey !== identityKey || !state.profile) {
      return;
    }
    set({ profile: { ...state.profile, ...changes } });
  },

  setPendingRoleSelection: (pending) => set({ pendingRoleSelection: pending }),

  setSelectedVehicleId: (vehicleId) => set({ selectedVehicleId: vehicleId }),

  clearSessionClientState: () => {
    set(createIdleSlice(get().profileRequestId + 1));
  },
}));
