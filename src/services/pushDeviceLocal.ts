/**
 * Local cache of the active Expo push registration (ATP-67).
 * Kept in services so Auth can unregister on logout without importing the notifications feature.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { unregisterPushDevice } from '@/services/api/devices';

const STORAGE_KEY = '@autotrack/push-device-registration';

export type LocalPushDeviceRegistration = {
  pushToken: string;
  deviceId: string;
  platform: 'IOS' | 'ANDROID' | 'WEB';
};

export async function saveLocalPushDeviceRegistration(
  registration: LocalPushDeviceRegistration
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(registration));
}

export async function readLocalPushDeviceRegistration(): Promise<LocalPushDeviceRegistration | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LocalPushDeviceRegistration>;
    if (
      typeof parsed.pushToken !== 'string' ||
      typeof parsed.deviceId !== 'string' ||
      (parsed.platform !== 'IOS' && parsed.platform !== 'ANDROID' && parsed.platform !== 'WEB')
    ) {
      return null;
    }
    return {
      pushToken: parsed.pushToken,
      deviceId: parsed.deviceId,
      platform: parsed.platform,
    };
  } catch {
    return null;
  }
}

export async function clearLocalPushDeviceRegistration(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

/**
 * Best-effort unregister before Firebase sign-out. Failures must not block logout.
 */
export async function unregisterLocalPushDeviceOnLogout(options?: {
  idToken?: string | null;
}): Promise<void> {
  const local = await readLocalPushDeviceRegistration();
  if (!local) return;

  try {
    await unregisterPushDevice(
      { pushToken: local.pushToken, deviceId: local.deviceId },
      { idToken: options?.idToken }
    );
  } catch {
    // Logout continues even if the API is unreachable.
  } finally {
    await clearLocalPushDeviceRegistration();
  }
}
