/**
 * Registers / refreshes the Expo push token with autotrack-api (ATP-67).
 * Failures never block the app; retries run in the background.
 */

import { Platform } from 'react-native';

import { registerPushDevice } from '@/services/api/devices';
import { ApiError, isAbortError } from '@/services/api/errors';
import {
  clearLocalPushDeviceRegistration,
  readLocalPushDeviceRegistration,
  saveLocalPushDeviceRegistration,
} from '@/services/pushDeviceLocal';

import { getInstallationDeviceId } from './installationDeviceId';
import { pushPlatformFromOs } from './pushPlatform';
import { maskPushToken, samePushToken } from './pushTokenPrivacy';

const RETRY_DELAYS_MS = [5_000, 15_000, 60_000, 180_000] as const;

type SyncState = {
  lastSyncedToken: string | null;
  inFlightToken: string | null;
  inFlight: Promise<boolean> | null;
  retryAttempt: number;
  retryTimer: ReturnType<typeof setTimeout> | null;
  pendingToken: string | null;
};

const state: SyncState = {
  lastSyncedToken: null,
  inFlightToken: null,
  inFlight: null,
  retryAttempt: 0,
  retryTimer: null,
  pendingToken: null,
};

function clearRetryTimer() {
  if (state.retryTimer) {
    clearTimeout(state.retryTimer);
    state.retryTimer = null;
  }
}

function logSyncFailure(token: string, error: unknown) {
  const masked = maskPushToken(token);
  const detail =
    error instanceof ApiError
      ? `${error.code ?? 'API_ERROR'} ${error.status}`
      : error instanceof Error
        ? error.message
        : 'unknown';
  console.warn(`[push] device sync failed for ${masked}: ${detail}`);
}

function scheduleRetry(token: string) {
  clearRetryTimer();
  if (state.retryAttempt >= RETRY_DELAYS_MS.length) {
    return;
  }
  const delay = RETRY_DELAYS_MS[state.retryAttempt] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
  state.retryAttempt += 1;
  state.pendingToken = token;
  state.retryTimer = setTimeout(() => {
    state.retryTimer = null;
    void syncPushDeviceWithApi(token).catch(() => undefined);
  }, delay);
}

/**
 * Idempotent PUT `/v1/devices`. Skips the network call when the same token is already synced.
 */
export async function syncPushDeviceWithApi(
  token: string,
  options?: { idToken?: string | null; force?: boolean }
): Promise<boolean> {
  const trimmed = token.trim();
  if (!trimmed) return false;

  if (!options?.force && samePushToken(state.lastSyncedToken, trimmed) && !state.pendingToken) {
    return true;
  }

  if (state.inFlight && samePushToken(state.inFlightToken, trimmed)) {
    return state.inFlight;
  }

  const run = (async () => {
    try {
      const deviceId = await getInstallationDeviceId();
      const platform = pushPlatformFromOs(Platform.OS);
      await registerPushDevice(
        { pushToken: trimmed, platform, deviceId },
        { idToken: options?.idToken }
      );
      await saveLocalPushDeviceRegistration({ pushToken: trimmed, deviceId, platform });
      state.lastSyncedToken = trimmed;
      state.retryAttempt = 0;
      state.pendingToken = null;
      clearRetryTimer();
      return true;
    } catch (error) {
      if (isAbortError(error)) {
        return false;
      }
      logSyncFailure(trimmed, error);
      scheduleRetry(trimmed);
      return false;
    } finally {
      state.inFlight = null;
      state.inFlightToken = null;
    }
  })();

  state.inFlight = run;
  state.inFlightToken = trimmed;
  return run;
}

/** Resets in-memory sync state (logout / tests). */
export function resetPushDeviceSyncState(): void {
  clearRetryTimer();
  state.lastSyncedToken = null;
  state.inFlightToken = null;
  state.inFlight = null;
  state.retryAttempt = 0;
  state.pendingToken = null;
}

/**
 * Prefills lastSyncedToken from AsyncStorage so post-login sync can skip duplicates.
 */
export async function hydratePushDeviceSyncState(): Promise<void> {
  if (state.lastSyncedToken) return;
  const local = await readLocalPushDeviceRegistration();
  if (local?.pushToken) {
    state.lastSyncedToken = local.pushToken;
  }
}

export async function clearPushDeviceSyncAfterUnregister(): Promise<void> {
  resetPushDeviceSyncState();
  await clearLocalPushDeviceRegistration();
}

/** Test helper — exposes whether a token is considered synced. */
export function getLastSyncedPushTokenForTests(): string | null {
  return state.lastSyncedToken;
}
