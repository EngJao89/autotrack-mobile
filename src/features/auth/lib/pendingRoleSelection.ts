import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Persists "needs role choice" across cold starts after a first-time bootstrap
 * (email register or Google first entry). Cleared when the user confirms a role.
 */
function storageKey(firebaseUid: string): string {
  return `@autotrack/pending-role-selection:${firebaseUid}`;
}

export async function markPendingRoleSelection(firebaseUid: string): Promise<void> {
  await AsyncStorage.setItem(storageKey(firebaseUid), '1');
}

export async function clearPendingRoleSelection(firebaseUid: string): Promise<void> {
  await AsyncStorage.removeItem(storageKey(firebaseUid));
}

export async function hasPendingRoleSelection(firebaseUid: string): Promise<boolean> {
  const value = await AsyncStorage.getItem(storageKey(firebaseUid));
  return value === '1';
}
