/**
 * Public API of the notifications feature
 * (ATP-69 inbox/preferences + ATP-68 routing + ATP-67 push permissions/device sync).
 * External modules must import only from `@/features/notifications`.
 */

export { NotificationBellButton } from './components/NotificationBellButton';
export { NotificationListItem } from './components/NotificationListItem';
export { PushNotificationsLifecycle } from './PushNotificationsLifecycle';
export { useNotificationDrivenReload } from './hooks/useNotificationDrivenReload';
export { usePendingNotificationSheet } from './hooks/usePendingNotificationSheet';
export { useUnreadCount } from './hooks/useUnreadCount';
export { notificationEventLabel } from './lib/eventLabels';
export {
  gateNotificationOpen,
  hrefForNotification,
  hrefForNotificationResource,
  planForNotification,
  planForNotificationResource,
} from './lib/navigateFromNotification';
export {
  PUSH_PERMISSION_BENEFIT_COPY,
  pushPermissionStatusLabel,
  shouldOfferOpenSettings,
} from './lib/pushPermissionCopy';
export {
  ensureAndroidNotificationChannel,
  registerForPushNotificationsAsync,
  type PushRegistrationResult,
  type RegisterForPushOptions,
} from './lib/registerForPush';
export { syncPushDeviceWithApi } from './lib/syncPushDevice';
export { NotificationPreferencesScreen } from './screens/NotificationPreferencesScreen';
export { NotificationsInboxScreen } from './screens/NotificationsInboxScreen';
export { useNotificationsStore } from './store/notificationsStore';
