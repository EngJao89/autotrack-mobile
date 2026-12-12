import { View } from 'react-native';

import { Button, Card, Loading, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

type NotificationListStateProps =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'mock' }
  | { kind: 'error'; message: string; onRetry: () => void };

export function NotificationListState(props: NotificationListStateProps) {
  const theme = useAppTheme();

  if (props.kind === 'loading') {
    return <Loading label="Carregando notificações…" />;
  }

  if (props.kind === 'mock') {
    return (
      <Card>
        <Text variant="body" color="secondary">
          Modo mock ativo — a caixa de notificações precisa da API real.
        </Text>
      </Card>
    );
  }

  if (props.kind === 'empty') {
    return (
      <Card>
        <Text variant="body" color="secondary">
          Nenhuma notificação por enquanto.
        </Text>
      </Card>
    );
  }

  return (
    <Card elevated>
      <View style={{ gap: theme.spacing[12] }}>
        <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
          {props.message}
        </Text>
        <Button label="Tentar novamente" onPress={props.onRetry} />
      </View>
    </Card>
  );
}
