import type { NotificationPreference } from '@/services/api';

/** Optimistic local update for a single preference row before the API responds. */
export function applyPreferencePatchLocally(
  items: NotificationPreference[],
  eventType: string,
  patch: Partial<Pick<NotificationPreference, 'inAppEnabled' | 'pushEnabled'>>
): NotificationPreference[] {
  return items.map((row) =>
    row.eventType === eventType ? { ...row, ...patch, isDefault: false } : row
  );
}
