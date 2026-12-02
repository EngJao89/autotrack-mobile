import { View } from 'react-native';

import { Button, Card, Loading, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

type MechanicLinksListStateProps =
  | { kind: 'loading'; label?: string }
  | { kind: 'empty'; title: string; message: string }
  | { kind: 'error'; message: string; onRetry: () => void };

export function MechanicLinksListState(props: MechanicLinksListStateProps) {
  const theme = useAppTheme();

  if (props.kind === 'loading') {
    return <Loading label={props.label ?? 'Carregando vínculos…'} />;
  }

  if (props.kind === 'empty') {
    return (
      <Card>
        <View style={{ gap: theme.spacing[8] }}>
          <Text variant="subtitle">{props.title}</Text>
          <Text variant="body" color="secondary">
            {props.message}
          </Text>
        </View>
      </Card>
    );
  }

  return (
    <Card>
      <View style={{ gap: theme.spacing[12] }}>
        <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
          {props.message}
        </Text>
        <Button label="Tentar novamente" onPress={props.onRetry} />
      </View>
    </Card>
  );
}
