import type { Href } from 'expo-router';

import type { AppNotification, NotificationResource } from '@/services/api';

/**
 * Maps a notification resource to an in-app route.
 * Falls back to the inbox when the resource type is unknown.
 */
export function hrefForNotificationResource(resource: NotificationResource | null): Href {
  if (!resource?.id) {
    return '/profile/notifications';
  }

  switch (resource.type) {
    case 'mechanic_link':
      return { pathname: '/profile/links/[id]', params: { id: resource.id } };
    case 'maintenance':
      // Dashboard detail is modal-based; open home so the user can locate the repair.
      return '/';
    case 'estimate':
      return '/';
    case 'vehicle':
      return { pathname: '/vehicles/[vehicleId]', params: { vehicleId: resource.id } };
    default:
      return '/profile/notifications';
  }
}

export function hrefForNotification(notification: AppNotification): Href {
  return hrefForNotificationResource(notification.resource);
}
