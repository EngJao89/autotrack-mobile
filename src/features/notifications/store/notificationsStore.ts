import { create } from 'zustand';

type NotificationsState = {
  unreadCount: number;
  expoPushToken: string | null;
  pushPermission: 'unknown' | 'granted' | 'denied' | 'unavailable';
  setUnreadCount: (count: number) => void;
  setExpoPushToken: (token: string | null) => void;
  setPushPermission: (status: NotificationsState['pushPermission']) => void;
  clear: () => void;
};

const INITIAL = {
  unreadCount: 0,
  expoPushToken: null as string | null,
  pushPermission: 'unknown' as const,
};

/**
 * Lightweight client cache for badge + push token (ATP-69 / Expo push client).
 * Inbox list stays in screen state; this store is for cross-screen cues.
 * Cleared on logout and identity switch via PushNotificationsLifecycle.
 */
export const useNotificationsStore = create<NotificationsState>((set) => ({
  ...INITIAL,
  setUnreadCount: (unreadCount) => set({ unreadCount: Math.max(0, unreadCount) }),
  setExpoPushToken: (expoPushToken) => set({ expoPushToken }),
  setPushPermission: (pushPermission) => set({ pushPermission }),
  clear: () => set({ ...INITIAL }),
}));
