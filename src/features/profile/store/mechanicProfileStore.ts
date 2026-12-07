import { create } from 'zustand';

import { ApiError, getMyMechanicProfile, isAbortError } from '@/services/api';
import type { MechanicProfile } from '@/services/api';

/**
 * Client cache for the authenticated mechanic's professional profile (ATP-59).
 * Memory-only; keyed by Firebase `identityKey`. Cleared when identity changes or on logout.
 * Does not own personal User profile data (that stays in sessionStore).
 */

export type MechanicProfileStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error';

type MechanicProfileState = {
  identityKey: string | null;
  status: MechanicProfileStatus;
  profile: MechanicProfile | null;
  error: string | null;
  requestId: number;

  /**
   * Loads `/v1/mechanic-profiles/me` for the given identity.
   * `404` → `missing` (incomplete professional profile — no fake data).
   */
  load: (identityKey: string, options?: { signal?: AbortSignal }) => Promise<void>;
  setProfile: (identityKey: string, profile: MechanicProfile) => void;
  clear: () => void;
};

function idleSlice(
  requestId: number
): Pick<MechanicProfileState, 'identityKey' | 'status' | 'profile' | 'error' | 'requestId'> {
  return {
    identityKey: null,
    status: 'idle',
    profile: null,
    error: null,
    requestId,
  };
}

export const useMechanicProfileStore = create<MechanicProfileState>((set, get) => ({
  ...idleSlice(0),

  load: async (identityKey, options) => {
    const prev = get();
    const requestId = prev.requestId + 1;
    const sameIdentity = prev.identityKey === identityKey;

    set({
      identityKey,
      requestId,
      status: 'loading',
      error: null,
      profile: sameIdentity ? prev.profile : null,
    });

    try {
      const profile = await getMyMechanicProfile({ signal: options?.signal });
      const state = get();
      if (requestId !== state.requestId || state.identityKey !== identityKey) {
        return;
      }
      set({ status: 'ready', profile, error: null });
    } catch (error) {
      if (isAbortError(error)) return;
      const state = get();
      if (requestId !== state.requestId || state.identityKey !== identityKey) {
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        set({ status: 'missing', profile: null, error: null });
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Não foi possível carregar o perfil profissional.';
      set({ status: 'error', profile: null, error: message });
    }
  },

  setProfile: (identityKey, profile) => {
    const state = get();
    if (state.identityKey !== identityKey) return;
    set({ status: 'ready', profile, error: null });
  },

  clear: () => {
    set(idleSlice(get().requestId + 1));
  },
}));
