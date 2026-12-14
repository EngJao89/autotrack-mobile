/**
 * Public API of the notifications feature (ATP-69 inbox/preferences + ATP-68 routing + push client).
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
  registerForPushNotificationsAsync,
  type PushRegistrationResult,
} from './lib/registerForPush';
export { NotificationPreferencesScreen } from './screens/NotificationPreferencesScreen';
export { NotificationsInboxScreen } from './screens/NotificationsInboxScreen';
export { useNotificationsStore } from './store/notificationsStore';
