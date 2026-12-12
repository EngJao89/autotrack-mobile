/**
 * Copy for the on-device push permission card (ATP-69).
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
