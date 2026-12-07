import { useCallback, useEffect, useRef } from 'react';

import { useAuth } from '@/features/auth';

import { useMechanicProfileStore } from '../store/mechanicProfileStore';

/**
 * Loads and refreshes the mechanic professional profile for the current session (ATP-59).
 * Owners / non-mechanics keep the store cleared. Clears automatically when identity changes.
 */
export function useMechanicProfile() {
  const { profile, profileStatus, isMockProfile } = useAuth();
  const identityKey = profile?.firebaseUid ?? null;
  const isMechanic = Boolean(profile?.isMechanic);

  const status = useMechanicProfileStore((s) => s.status);
  const mechanicProfile = useMechanicProfileStore((s) => s.profile);
  const error = useMechanicProfileStore((s) => s.error);

  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    if (!identityKey || !isMechanic || isMockProfile) {
      useMechanicProfileStore.getState().clear();
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    await useMechanicProfileStore.getState().load(identityKey, { signal: controller.signal });
  }, [identityKey, isMechanic, isMockProfile]);

  useEffect(() => {
    if (profileStatus !== 'ready' || !identityKey || !isMechanic || isMockProfile) {
      useMechanicProfileStore.getState().clear();
      return;
    }

    void refresh();

    return () => {
      abortRef.current?.abort();
    };
  }, [profileStatus, identityKey, isMechanic, isMockProfile, refresh]);

  return {
    status,
    mechanicProfile,
    error,
    isMockProfile,
    refresh,
    isMechanic,
  };
}
