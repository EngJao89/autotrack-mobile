import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, Screen, Text, Button } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { DeleteAccountFlow } from '../components/DeleteAccountFlow';

/**
 * Account management (ATP-53): privacy information and account deletion.
 * Sign out stays on the Profile tab. Order of operations for deletion: docs/account-management.md.
 */
export function ManageAccountScreen() {
  const theme = useAppTheme();
  const { profile, status } = useAuth();

  // After deletion the session is cleared; the auth gate navigates to login.
  if (status !== 'authenticated') {
    return <Screen>{null}</Screen>;
  }

  return (
    <Screen scroll>
      <View style={{ gap: theme.spacing[20] }}>
        <View style={{ gap: theme.spacing[4] }}>
          <Text variant="title">Gerenciar conta</Text>
          {profile?.email ? (
            <Text variant="body" color="secondary">
              {profile.email}
            </Text>
          ) : null}
        </View>

        <Card>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="subtitle">Privacidade de dados</Text>
            <Text variant="bodySmall" color="secondary">
              Veja quais dados o app trata e para que servem.
            </Text>
            <Button
              label="Ver informações de privacidade"
              variant="secondary"
              onPress={() => router.push('/profile/privacy')}
              testID="open-privacy"
            />
          </View>
        </Card>

        <Card elevated>
          <DeleteAccountFlow />
        </Card>

        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
