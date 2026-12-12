import { useCallback, useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAuth } from '@/features/auth';
import { getUnreadNotificationCount } from '@/services/api';

import { useNotificationsStore } from '../store/notificationsStore';

/**
 * Keeps the unread badge in sync while authenticated with a real API profile.
 */
export function useUnreadCount() {
  const { status, profileStatus, isMockProfile } = useAuth();
  const unreadCount = useNotificationsStore((s) => s.unreadCount);
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    if (status !== 'authenticated' || profileStatus !== 'ready' || isMockProfile) {
      setUnreadCount(0);
      return 0;
    }

    const requestId = ++requestIdRef.current;
    try {
      const { unreadCount: next } = await getUnreadNotificationCount();
      if (requestId !== requestIdRef.current) return next;
      setUnreadCount(next);
      return next;
    } catch {
      return useNotificationsStore.getState().unreadCount;
    }
  }, [status, profileStatus, isMockProfile, setUnreadCount]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next === 'active') {
        void refresh();
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [refresh]);

  return { unreadCount, refresh };
}
