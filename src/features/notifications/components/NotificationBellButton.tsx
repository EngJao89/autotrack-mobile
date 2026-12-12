import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, IconButton } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { useNotificationsStore } from '../store/notificationsStore';

type NotificationBellButtonProps = {
  testID?: string;
};

/**
 * Header cue for the in-app notification inbox (ATP-69).
 */
export function NotificationBellButton({
  testID = 'open-notifications',
}: NotificationBellButtonProps) {
  const theme = useAppTheme();
  const unreadCount = useNotificationsStore((s) => s.unreadCount);

  const label =
    unreadCount > 0 ? `Abrir notificações, ${unreadCount} não lidas` : 'Abrir notificações';

  return (
    <View style={{ position: 'relative' }}>
      <IconButton
        icon={unreadCount > 0 ? 'notifications' : 'notifications-outline'}
        accessibilityLabel={label}
        onPress={() => router.push('/profile/notifications')}
        testID={testID}
      />
      {unreadCount > 0 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: theme.spacing[4],
            right: theme.spacing[4],
          }}
        >
          <Badge
            label={unreadCount > 99 ? '99+' : String(unreadCount)}
            tone="error"
            testID={`${testID}-badge`}
          />
        </View>
      ) : null}
    </View>
  );
}
