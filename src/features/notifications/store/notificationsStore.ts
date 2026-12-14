import { create } from 'zustand';

import type { SheetOpenTarget } from '../lib/navigateFromNotification';
import type { ParsedNotificationData } from '../lib/parseNotificationData';

export type PendingNotificationOpen = ParsedNotificationData & {
  responseKey: string;
};

type NotificationsState = {
  unreadCount: number;
  expoPushToken: string | null;
  pushPermission: 'unknown' | 'granted' | 'denied' | 'unavailable';
  /** Queued deep link (cold start / tap while logged out / awaiting profile). */
  pendingNotificationOpen: PendingNotificationOpen | null;
  /** Last handled OS response key — prevents duplicate navigation. */
  lastHandledResponseKey: string | null;
  /** Bumped on foreground push so lists/dashboard can refresh. */
  dataRefreshNonce: number;
  /** Home screens open this sheet after navigating from a notification. */
  pendingSheetOpen: SheetOpenTarget | null;
  setUnreadCount: (count: number) => void;
  setExpoPushToken: (token: string | null) => void;
  setPushPermission: (status: NotificationsState['pushPermission']) => void;
  queueNotificationOpen: (pending: PendingNotificationOpen) => void;
  clearPendingNotificationOpen: () => void;
  markResponseHandled: (responseKey: string) => void;
  bumpDataRefresh: () => void;
  setPendingSheetOpen: (sheet: SheetOpenTarget | null) => void;
  consumePendingSheetOpen: () => SheetOpenTarget | null;
  /** Clears session cues; keeps pending open unless `dropPendingOpen`. */
  clearSessionCues: (options?: { dropPendingOpen?: boolean }) => void;
  clear: () => void;
};

const SESSION_INITIAL = {
  unreadCount: 0,
  expoPushToken: null as string | null,
  pushPermission: 'unknown' as const,
  dataRefreshNonce: 0,
  pendingSheetOpen: null as SheetOpenTarget | null,
};

const INITIAL = {
  ...SESSION_INITIAL,
  pendingNotificationOpen: null as PendingNotificationOpen | null,
  lastHandledResponseKey: null as string | null,
};

/**
 * Lightweight client cache for badge + push token + deep-link queue (ATP-69 / ATP-68 / ATP-67).
 * Inbox list stays in screen state; this store is for cross-screen cues.
 */
export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  ...INITIAL,
  setUnreadCount: (unreadCount) => set({ unreadCount: Math.max(0, unreadCount) }),
  setExpoPushToken: (expoPushToken) => set({ expoPushToken }),
  setPushPermission: (pushPermission) => set({ pushPermission }),
  queueNotificationOpen: (pending) => {
    const last = get().lastHandledResponseKey;
    if (last && last === pending.responseKey) return;
    set({ pendingNotificationOpen: pending });
  },
  clearPendingNotificationOpen: () => set({ pendingNotificationOpen: null }),
  markResponseHandled: (responseKey) =>
    set({ lastHandledResponseKey: responseKey, pendingNotificationOpen: null }),
  bumpDataRefresh: () => set((s) => ({ dataRefreshNonce: s.dataRefreshNonce + 1 })),
  setPendingSheetOpen: (pendingSheetOpen) => set({ pendingSheetOpen }),
  consumePendingSheetOpen: () => {
    const sheet = get().pendingSheetOpen;
    if (sheet) set({ pendingSheetOpen: null });
    return sheet;
  },
  clearSessionCues: (options) =>
    set((s) => ({
      ...SESSION_INITIAL,
      pendingNotificationOpen: options?.dropPendingOpen ? null : s.pendingNotificationOpen,
      lastHandledResponseKey: options?.dropPendingOpen ? null : s.lastHandledResponseKey,
    })),
  clear: () => set({ ...INITIAL }),
}));

/** Helper for tests / non-React callers. */
export function buildPendingFromParsed(
  parsed: ParsedNotificationData,
  responseKey: string
): PendingNotificationOpen {
  return { ...parsed, responseKey };
}
