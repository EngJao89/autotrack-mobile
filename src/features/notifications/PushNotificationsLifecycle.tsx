import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { appRoleFromProfile, useAuth, useSessionStore } from '@/features/auth';
import { getUnreadNotificationCount } from '@/services/api';

import { useUnreadCount } from './hooks/useUnreadCount';
import { openNotificationNavigation } from './lib/openNotificationNavigation';
import { notificationResponseKey, parseNotificationData } from './lib/parseNotificationData';
import { mapPushRegistrationFailureToPermission } from './lib/pushPermissionCopy';
import { registerForPushNotificationsAsync } from './lib/registerForPush';
import {
  hydratePushDeviceSyncState,
  resetPushDeviceSyncState,
  syncPushDeviceWithApi,
} from './lib/syncPushDevice';
import { useNotificationsStore } from './store/notificationsStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function syncAppIconBadge(count: number) {
  if (Platform.OS === 'web') return;
  void Notifications.setBadgeCountAsync(Math.max(0, count)).catch(() => undefined);
}

/**
 * Foreground banner/sound, tap (background + cold start), role-aware navigation,
 * pending open after login, unread badge sync (ATP-68),
 * silent push-token sync after login when permission is already granted (ATP-67).
 */
export function PushNotificationsLifecycle() {
  const { status, profile, profileStatus, isMockProfile, pendingRoleSelection } = useAuth();
  const identityKey = useSessionStore((s) => s.identityKey);
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);
  const setExpoPushToken = useNotificationsStore((s) => s.setExpoPushToken);
  const setPushPermission = useNotificationsStore((s) => s.setPushPermission);
  const clearSessionCues = useNotificationsStore((s) => s.clearSessionCues);
  const queueNotificationOpen = useNotificationsStore((s) => s.queueNotificationOpen);
  const clearPendingNotificationOpen = useNotificationsStore((s) => s.clearPendingNotificationOpen);
  const markResponseHandled = useNotificationsStore((s) => s.markResponseHandled);
  const bumpDataRefresh = useNotificationsStore((s) => s.bumpDataRefresh);
  const setPendingSheetOpen = useNotificationsStore((s) => s.setPendingSheetOpen);
  const pendingNotificationOpen = useNotificationsStore((s) => s.pendingNotificationOpen);
  const lastHandledResponseKey = useNotificationsStore((s) => s.lastHandledResponseKey);
  const unreadCount = useNotificationsStore((s) => s.unreadCount);

  const wasAuthenticatedRef = useRef(false);
  const openingRef = useRef(false);
  /** Bumped after each open settles so a tap queued mid-flight is flushed. */
  const [flushGeneration, setFlushGeneration] = useState(0);

  // Single mounted poller for badge sync (bell buttons only read the store).
  useUnreadCount();

  useEffect(() => {
    syncAppIconBadge(unreadCount);
  }, [unreadCount]);

  // Drop session cues on logout; keep cold-start pending until a real logout.
  useEffect(() => {
    if (status === 'authenticated' && identityKey != null) {
      wasAuthenticatedRef.current = true;
      return;
    }

    clearSessionCues({ dropPendingOpen: wasAuthenticatedRef.current });
    if (wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      resetPushDeviceSyncState();
    }
  }, [status, identityKey, clearSessionCues]);

  // After login: obtain token only if permission already granted (no OS prompt), then register.
  useEffect(() => {
    if (
      status !== 'authenticated' ||
      profileStatus !== 'ready' ||
      isMockProfile ||
      pendingRoleSelection ||
      Platform.OS === 'web'
    ) {
      return;
    }

    let cancelled = false;

    void (async () => {
      await hydratePushDeviceSyncState();
      if (cancelled) return;

      const result = await registerForPushNotificationsAsync({ requestPermission: false });
      if (cancelled) return;

      if (!result.ok) {
        setPushPermission(mapPushRegistrationFailureToPermission(result.reason));
        return;
      }

      setExpoPushToken(result.token);
      setPushPermission('granted');
      // Force once per session so lastUsedAt stays fresh without spamming duplicates mid-session.
      await syncPushDeviceWithApi(result.token, { force: true });
    })();

    return () => {
      cancelled = true;
    };
  }, [
    status,
    profileStatus,
    isMockProfile,
    pendingRoleSelection,
    setExpoPushToken,
    setPushPermission,
  ]);

  // Native device token rolled → refresh Expo push token and re-register with the API.
  useEffect(() => {
    if (
      status !== 'authenticated' ||
      profileStatus !== 'ready' ||
      isMockProfile ||
      Platform.OS === 'web'
    ) {
      return;
    }

    const sub = Notifications.addPushTokenListener(() => {
      void (async () => {
        const result = await registerForPushNotificationsAsync({ requestPermission: false });
        if (!result.ok) return;
        setExpoPushToken(result.token);
        await syncPushDeviceWithApi(result.token, { force: true });
      })();
    });

    return () => sub.remove();
  }, [status, profileStatus, isMockProfile, setExpoPushToken]);

  const enqueueFromResponse = (response: Notifications.NotificationResponse | null) => {
    if (!response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    const parsed = parseNotificationData(data);
    const responseKey = notificationResponseKey({
      notificationId: parsed.notificationId,
      identifier: response.notification.request.identifier,
      date: response.notification.date,
    });

    queueNotificationOpen({ ...parsed, responseKey });
  };

  // Cold start: capture the tap that launched the app (before auth is ready).
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let cancelled = false;
    void (async () => {
      const last = await Notifications.getLastNotificationResponseAsync();
      if (cancelled || !last) return;
      enqueueFromResponse(last);
      await Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
    })();

    return () => {
      cancelled = true;
    };
    // Intentionally once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cold start capture
  }, []);

  // Background / foreground taps while running.
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const sub = Notifications.addNotificationResponseReceivedListener((event) => {
      enqueueFromResponse(event);
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stable queue helper
  }, []);

  // Foreground receive: refresh unread + signal lists/dashboard.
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
      bumpDataRefresh();
      void getUnreadNotificationCount()
        .then(({ unreadCount: next }) => setUnreadCount(next))
        .catch(() => undefined);
    });

    return () => received.remove();
  }, [status, profileStatus, isMockProfile, setUnreadCount, bumpDataRefresh]);

  // Flush queued open when the session can navigate safely (after role selection too).
  useEffect(() => {
    if (
      status !== 'authenticated' ||
      profileStatus !== 'ready' ||
      !profile ||
      isMockProfile ||
      pendingRoleSelection ||
      Platform.OS === 'web' ||
      !pendingNotificationOpen ||
      openingRef.current
    ) {
      return;
    }

    const pending = pendingNotificationOpen;
    const role = appRoleFromProfile(profile);
    openingRef.current = true;

    void openNotificationNavigation({
      parsed: pending,
      responseKey: pending.responseKey,
      role,
      profileUserId: profile.id,
      lastHandledResponseKey,
      navigate: (href) => {
        router.push(href);
      },
      onSheet: (sheet) => setPendingSheetOpen(sheet),
      markHandled: markResponseHandled,
    })
      .catch(() => {
        clearPendingNotificationOpen();
      })
      .finally(() => {
        openingRef.current = false;
        setFlushGeneration((n) => n + 1);
        void getUnreadNotificationCount()
          .then(({ unreadCount: next }) => setUnreadCount(next))
          .catch(() => undefined);
      });
  }, [
    status,
    profileStatus,
    profile,
    isMockProfile,
    pendingRoleSelection,
    pendingNotificationOpen,
    lastHandledResponseKey,
    markResponseHandled,
    setPendingSheetOpen,
    setUnreadCount,
    clearPendingNotificationOpen,
    flushGeneration,
  ]);

  return null;
}
