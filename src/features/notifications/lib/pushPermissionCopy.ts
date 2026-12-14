/**
 * Copy for the on-device push permission card (ATP-67 / ATP-69).
 */

export type PushPermissionStatus = 'unknown' | 'granted' | 'denied' | 'unavailable';

export function shouldOfferOpenSettings(permission: PushPermissionStatus): boolean {
  return permission === 'denied';
}

export function pushPermissionStatusLabel(permission: PushPermissionStatus): string {
  switch (permission) {
    case 'granted':
      return 'Permissão concedida';
    case 'denied':
      return 'Permissão desativada nas configurações do sistema';
    case 'unavailable':
      return 'Push indisponível neste ambiente';
    default:
      return 'Permissão ainda não verificada';
  }
}

/** Short benefit copy shown before the OS permission prompt (contextual opt-in). */
export const PUSH_PERMISSION_BENEFIT_COPY =
  'Receba alertas de orçamentos, manutenções e vínculos com mecânicos mesmo com o app fechado.';

export function mapPushRegistrationFailureToPermission(reason: string): PushPermissionStatus {
  if (reason === 'permission_denied' || reason === 'permission_blocked') {
    return 'denied';
  }
  if (reason === 'web' || reason === 'not_device' || reason === 'expo_go') {
    return 'unavailable';
  }
  return 'unavailable';
}
