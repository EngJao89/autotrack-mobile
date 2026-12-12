import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useAuth, useSessionStore } from '@/features/auth';
import { getUnreadNotificationCount } from '@/services/api';

import { useUnreadCount } from './hooks/useUnreadCount';
import { hrefForNotificationResource } from './lib/navigateFromNotification';
import { useNotificationsStore } from './store/notificationsStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function resourceFromData(data: Record<string, unknown> | undefined) {
  if (!data) return null;
  const type = typeof data.resourceType === 'string' ? data.resourceType : null;
  const id = typeof data.resourceId === 'string' ? data.resourceId : null;
  if (!type || !id) return null;
  return { type, id };
}

/**
 * Wires foreground handler + tap/receive listeners after auth.
 * OS permission prompt stays user-driven (preferências); does not invent a devices API.
 */
export function PushNotificationsLifecycle() {
  const { status, profileStatus, isMockProfile } = useAuth();
  const identityKey = useSessionStore((s) => s.identityKey);
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);
  const clear = useNotificationsStore((s) => s.clear);
  // Single mounted poller for badge sync (bell buttons only read the store).
  useUnreadCount();

  // Clear badge/token on logout and mid identity-switch (session identityKey → null).
  useEffect(() => {
    if (status !== 'authenticated' || identityKey == null) {
      clear();
    }
  }, [status, identityKey, clear]);

  useEffect(() => {
    if (
      status !== 'authenticated' ||
      profileStatus !== 'ready' ||
      isMockProfile ||
      Platform.OS === 'web'
    ) {
      return;
    }

    const received = Notifications.addNotificationReceivedListener(() => {
      void getUnreadNotificationCount()
        .then(({ unreadCount }) => setUnreadCount(unreadCount))
        .catch(() => undefined);
    });

    const response = Notifications.addNotificationResponseReceivedListener((event) => {
      const data = event.notification.request.content.data as Record<string, unknown> | undefined;
      const resource = resourceFromData(data);
      router.push(hrefForNotificationResource(resource));
      void getUnreadNotificationCount()
        .then(({ unreadCount }) => setUnreadCount(unreadCount))
        .catch(() => undefined);
    });

    return () => {
      received.remove();
      response.remove();
    };
  }, [status, profileStatus, isMockProfile, setUnreadCount]);

  return null;
}
