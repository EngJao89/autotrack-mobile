import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, Button, Card, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

type PendingLinksBannerProps = {
  count: number;
};

/**
 * Owner-only cue when mechanic link requests await approval (ADR 0004 / ATP-60).
 * No value-approval workflow — the ADR does not include cost approval.
 */
export function PendingLinksBanner({ count }: PendingLinksBannerProps) {
  const theme = useAppTheme();
  if (count <= 0) return null;

  const label =
    count === 1
      ? '1 solicitação de mecânico aguardando aprovação.'
      : `${count} solicitações de mecânico aguardando aprovação.`;

  return (
    <Card elevated testID="pending-mechanic-links-banner">
      <View style={{ gap: theme.spacing[12] }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing[8], alignItems: 'center' }}>
          <Badge label="Pendente" tone="warning" />
          <Text variant="body" weight="semibold" style={{ flex: 1 }}>
            Vínculos
          </Text>
        </View>
        <Text variant="body" color="secondary">
          {label}
        </Text>
        <Button
          label="Revisar solicitações"
          variant="secondary"
          onPress={() => router.push({ pathname: '/profile/links' })}
        />
      </View>
    </Card>
  );
}
