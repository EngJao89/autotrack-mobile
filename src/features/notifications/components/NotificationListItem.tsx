import { Pressable, View } from 'react-native';

import { Badge, Text } from '@/components/ui';
import type { AppNotification } from '@/services/api';
import { useAppTheme } from '@/theme';

import { notificationEventLabel } from '../lib/eventLabels';

type NotificationListItemProps = {
  item: AppNotification;
  onPress: (item: AppNotification) => void;
};

function formatRelative(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationListItem({ item, onPress }: NotificationListItemProps) {
  const theme = useAppTheme();
  const unread = item.readAt == null;
  const typeLabel = notificationEventLabel(item.type);
  const readLabel = unread ? 'não lida' : 'lida';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${typeLabel}. ${item.title}. ${item.body}. ${readLabel}`}
      accessibilityState={{ selected: unread }}
      onPress={() => onPress(item)}
      style={({ pressed }) => ({
        opacity: pressed ? theme.opacity.pressed : 1,
        backgroundColor: unread
          ? `${theme.colors.brand.primary}10`
          : theme.colors.background.surface,
        borderRadius: theme.radii.lg,
        padding: theme.spacing[16],
        gap: theme.spacing[8],
        borderWidth: 1,
        borderColor: theme.colors.border.default,
      })}
      testID={`notification-item-${item.id}`}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing[8] }}>
        {unread ? <Badge label="Nova" tone="info" /> : null}
        <Text variant="caption" color="secondary" style={{ flex: 1 }}>
          {notificationEventLabel(item.type)}
        </Text>
        <Text variant="caption" color="secondary">
          {formatRelative(item.createdAt)}
        </Text>
      </View>
      <Text variant="subtitle">{item.title}</Text>
      <Text variant="body" color="secondary">
        {item.body}
      </Text>
    </Pressable>
  );
}
