/**
 * Stable per-install id for `/v1/devices` (ATP-67). Not the Firebase/user id.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const STORAGE_KEY = '@autotrack/push-installation-id';

export async function getInstallationDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(STORAGE_KEY);
  if (existing && existing.trim()) {
    return existing.trim().slice(0, 128);
  }

  const created = Crypto.randomUUID();
  await AsyncStorage.setItem(STORAGE_KEY, created);
  return created;
}
