import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { DELETION_POLICY_TEXT, PRIVACY_ITEMS, PRIVACY_TEXT_REVIEWED } from '../lib/privacyContent';

/**
 * Privacy information (ATP-53): which data is handled and what for.
 * Descriptive only — no legal policy is invented here; see `lib/privacyContent.ts`.
 */
export function PrivacyScreen() {
  const theme = useAppTheme();

  return (
    <Screen scroll>
      <View style={{ gap: theme.spacing[20] }}>
        <View style={{ gap: theme.spacing[8] }}>
          <Text variant="title">Privacidade de dados</Text>
          <Text variant="body" color="secondary">
            Dados que o AutoTrack trata e para que cada um é usado no app.
          </Text>
          {PRIVACY_TEXT_REVIEWED ? null : (
            <View style={{ gap: theme.spacing[4] }}>
              <Badge label="Texto em revisão" tone="warning" />
              <Text variant="caption" color="secondary">
                Este texto descreve os dados do app e ainda aguarda revisão do responsável.
              </Text>
            </View>
          )}
        </View>

        {PRIVACY_ITEMS.map((item) => (
          <Card key={item.id} testID={`privacy-${item.id}`}>
            <View style={{ gap: theme.spacing[8] }}>
              <Text variant="subtitle">{item.title}</Text>
              <View style={{ gap: theme.spacing[4] }}>
                <Text variant="label" color="secondary">
                  Dados
                </Text>
                <Text variant="bodySmall">{item.data}</Text>
              </View>
              <View style={{ gap: theme.spacing[4] }}>
                <Text variant="label" color="secondary">
                  Para que serve
                </Text>
                <Text variant="bodySmall">{item.purpose}</Text>
              </View>
            </View>
          </Card>
        ))}

        <Card elevated>
          <View style={{ gap: theme.spacing[8] }}>
            <Text variant="subtitle">Exclusão da conta</Text>
            <Text variant="bodySmall">{DELETION_POLICY_TEXT}</Text>
          </View>
        </Card>

        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
