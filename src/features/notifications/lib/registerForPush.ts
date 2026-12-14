import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type PushRegistrationResult =
  | { ok: true; token: string }
  | {
      ok: false;
      reason: 'web' | 'permission_denied' | 'no_project_id' | 'unavailable' | 'error';
      message?: string;
    };

function resolveEasProjectId(): string | undefined {
  return (
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId
  );
}

/**
 * Requests OS permission and returns an Expo push token when possible.
 * Remote device registration with autotrack-api is deferred until the devices endpoint ships (ATP-64 dependency).
 */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return { ok: false, reason: 'web' };
  }

  if (!Device.isDevice && Platform.OS === 'ios') {
    // iOS Simulator can receive tokens on recent Xcode, but FCM/APNs delivery still needs a real build.
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Geral',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#208AEF',
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }

  if (status !== 'granted') {
    return { ok: false, reason: 'permission_denied' };
  }

  const projectId = resolveEasProjectId();
  if (!projectId) {
    return {
      ok: false,
      reason: 'no_project_id',
      message:
        'EAS projectId ausente — defina EXPO_PUBLIC_EAS_PROJECT_ID (ou extra.eas.projectId) para obter o Expo push token.',
    };
  }

  try {
    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;
    if (!token) {
      return { ok: false, reason: 'unavailable' };
    }
    return { ok: true, token };
  } catch (error) {
    return {
      ok: false,
      reason: 'error',
      message: error instanceof Error ? error.message : 'Falha ao obter o token de push.',
    };
  }
}
