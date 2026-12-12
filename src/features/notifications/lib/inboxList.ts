import type { AppNotification } from '@/services/api';

/** Apply a server-updated notification into the local inbox list. */
export function replaceNotificationItem(
  list: AppNotification[],
  updated: AppNotification
): AppNotification[] {
  return list.map((row) => (row.id === updated.id ? updated : row));
}

/** Mark every unread row as read with a shared timestamp (optimistic mark-all). */
export function markAllNotificationsLocally(
  list: AppNotification[],
  readAt: string
): AppNotification[] {
  return list.map((row) => (row.readAt ? row : { ...row, readAt }));
}

/** Decrement unread badge without going below zero. */
export function decrementUnreadCount(count: number): number {
  return Math.max(0, count - 1);
}
