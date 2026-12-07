import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, Button, Card, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

/**
 * Shown when a mechanic has no professional profile row yet (`GET /me` → 404).
 * No placeholder / fictional data — only a clear CTA to complete the profile (ATP-59).
 */
export function IncompleteMechanicProfileCard() {
  const theme = useAppTheme();

  return (
    <Card elevated testID="incomplete-mechanic-profile">
      <View style={{ gap: theme.spacing[12] }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing[8], alignItems: 'center' }}>
          <Badge label="Incompleto" tone="warning" />
          <Text variant="body" weight="semibold" style={{ flex: 1 }}>
            Perfil profissional
          </Text>
        </View>
        <Text variant="body" color="secondary">
          Complete seus dados profissionais (oficina, especialidades e local de atendimento) para
          que proprietários vinculados possam te encontrar.
        </Text>
        <Button
          label="Completar perfil profissional"
          onPress={() => router.push('/profile/edit')}
          testID="complete-mechanic-profile"
        />
      </View>
    </Card>
  );
}
