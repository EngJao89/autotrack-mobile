import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Card, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useAppTheme } from '@/theme';

/**
 * Initial home for mechanic accounts (ATP-58).
 * Vehicle/link workflows land in follow-up tasks; this screen anchors role-based navigation.
 */
export function MechanicHomeScreen() {
  const theme = useAppTheme();
  const { profile } = useAuth();

  return (
    <Screen scroll testID="mechanic-home-screen">
      <View style={{ gap: theme.spacing[20], paddingVertical: theme.spacing[16] }}>
        <View style={{ gap: theme.spacing[8] }}>
          <Text variant="caption" color="brand" weight="semibold">
            Conta de mecânico
          </Text>
          <Text variant="title">Olá{profile?.name ? `, ${profile.name}` : ''}</Text>
          <Text variant="body" color="secondary">
            Aqui você acompanha os veículos liberados pelos proprietários com vínculo ativo.
          </Text>
        </View>

        <Card elevated>
          <View style={{ gap: theme.spacing[12] }}>
            <View style={{ flexDirection: 'row', gap: theme.spacing[12], alignItems: 'center' }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: theme.radii.md,
                  backgroundColor: theme.colors.background.canvas,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="link-outline" size={22} color={theme.colors.brand.primary} />
              </View>
              <Text variant="body" weight="semibold">
                Vínculos com proprietários
              </Text>
            </View>
            <Text variant="bodySmall" color="secondary">
              Convites e lista de oficinas vinculadas entram em uma próxima entrega. O acesso aos
              veículos continua autorizado pela API.
            </Text>
          </View>
        </Card>
      </View>
    </Screen>
  );
}
