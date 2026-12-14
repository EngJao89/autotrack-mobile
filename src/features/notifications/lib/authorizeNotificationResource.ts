import {
  ApiError,
  getMaintenance,
  getMechanicLink,
  getRepairEstimate,
  getVehicle,
  type NotificationResource,
} from '@/services/api';

export type ResourceAccessResult = 'ok' | 'not_found' | 'unauthorized' | 'error' | 'skip';

/**
 * Confirms the signed-in user can still access the resource before navigating.
 * Unknown resource types skip the probe (route falls back to inbox).
 */
export async function authorizeNotificationResource(
  resource: NotificationResource | null
): Promise<ResourceAccessResult> {
  if (!resource?.id) return 'skip';

  try {
    switch (resource.type) {
      case 'mechanic_link':
        await getMechanicLink(resource.id);
        return 'ok';
      case 'maintenance':
        await getMaintenance(resource.id);
        return 'ok';
      case 'estimate':
        await getRepairEstimate(resource.id);
        return 'ok';
      case 'vehicle':
        await getVehicle(resource.id);
        return 'ok';
      default:
        return 'skip';
    }
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) return 'not_found';
      if (error.status === 401 || error.status === 403) return 'unauthorized';
    }
    return 'error';
  }
}
