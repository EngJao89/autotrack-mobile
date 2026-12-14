import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type PushRegistrationReason =
  | 'web'
  | 'not_device'
  | 'expo_go'
  | 'permission_denied'
  | 'permission_blocked'
  | 'no_project_id'
  | 'unavailable'
  | 'error';

export type PushRegistrationResult =
  | { ok: true; token: string }
  | {
      ok: false;
      reason: PushRegistrationReason;
      message?: string;
      canAskAgain?: boolean;
    };

export type RegisterForPushOptions = {
  /**
   * When false, only returns a token if OS permission is already granted
   * (used after login — never prompts on cold start).
   */
  requestPermission?: boolean;
};

const ANDROID_DEFAULT_CHANNEL_ID = 'default';

function resolveEasProjectId(): string | undefined {
  return (
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId
  );
}

function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

/**
 * Android 13+ only shows the permission prompt after a channel exists.
 * Must run before requestPermissions / getExpoPushToken.
 */
export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(ANDROID_DEFAULT_CHANNEL_ID, {
    name: 'Geral',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#208AEF',
  });
}

/**
 * Requests OS permission (optional) and returns an Expo push token when possible.
 * Does not call the API — use `syncPushDeviceWithApi` for backend registration.
 */
export async function registerForPushNotificationsAsync(
  options: RegisterForPushOptions = {}
): Promise<PushRegistrationResult> {
  const requestPermission = options.requestPermission !== false;

  if (Platform.OS === 'web') {
    return {
      ok: false,
      reason: 'web',
      message: 'Push remoto não está disponível na versão web.',
    };
  }

  if (!Device.isDevice) {
    return {
      ok: false,
      reason: 'not_device',
      message:
        'Push requer um dispositivo físico. Emuladores/simuladores não obtêm token de produção neste fluxo.',
    };
  }

  if (isExpoGo()) {
    return {
      ok: false,
      reason: 'expo_go',
      message:
        'Push remoto não funciona no Expo Go neste SDK. Use um development build (EAS) para testar.',
    };
  }

  await ensureAndroidNotificationChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  let canAskAgain = current.canAskAgain;

  if (status !== 'granted') {
    if (!requestPermission) {
      return {
        ok: false,
        reason: canAskAgain === false ? 'permission_blocked' : 'permission_denied',
        message: 'Permissão de notificações ainda não concedida neste aparelho.',
        canAskAgain,
      };
    }

    if (canAskAgain === false) {
      return {
        ok: false,
        reason: 'permission_blocked',
        message:
          'As notificações estão bloqueadas nas configurações do sistema. Abra as configurações para ativá-las.',
        canAskAgain: false,
      };
    }

    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
    canAskAgain = requested.canAskAgain;
  }

  if (status !== 'granted') {
    const blocked = canAskAgain === false;
    return {
      ok: false,
      reason: blocked ? 'permission_blocked' : 'permission_denied',
      message: blocked
        ? 'As notificações estão bloqueadas nas configurações do sistema. Abra as configurações para ativá-las.'
        : 'Permissão de notificações negada.',
      canAskAgain,
    };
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
      return { ok: false, reason: 'unavailable', message: 'Token de push indisponível.' };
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
