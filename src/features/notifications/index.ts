/**
 * Public API of the notifications feature (ATP-69 inbox/preferences + ATP-64 push client).
 * External modules must import only from `@/features/notifications`.
 */

export { NotificationBellButton } from './components/NotificationBellButton';
export { NotificationListItem } from './components/NotificationListItem';
export { PushNotificationsLifecycle } from './PushNotificationsLifecycle';
export { notificationEventLabel } from './lib/eventLabels';
export { hrefForNotification, hrefForNotificationResource } from './lib/navigateFromNotification';
export {
  registerForPushNotificationsAsync,
  type PushRegistrationResult,
} from './lib/registerForPush';
export { NotificationPreferencesScreen } from './screens/NotificationPreferencesScreen';
export { NotificationsInboxScreen } from './screens/NotificationsInboxScreen';
export { useUnreadCount } from './hooks/useUnreadCount';
export { useNotificationsStore } from './store/notificationsStore';
