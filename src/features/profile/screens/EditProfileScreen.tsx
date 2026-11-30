import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { EditProfileForm } from '../components/EditProfileForm';

/**
 * Edit the authenticated profile (ATP-51), opened from the Profile tab.
 * Mock profiles are read-only: they have no server record to update.
 */
export function EditProfileScreen() {
  const theme = useAppTheme();
  const { profile, isMockProfile } = useAuth();

  if (!profile || isMockProfile) {
    return (
      <Screen scroll>
        <Card>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="subtitle">
              {profile ? 'Edição indisponível' : 'Perfil indisponível'}
            </Text>
            <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
              {profile
                ? 'Dados de exemplo do modo mock não podem ser editados. Desligue EXPO_PUBLIC_API_MOCK para editar pela API.'
                : 'Não foi possível carregar seu perfil agora. Volte e tente novamente.'}
            </Text>
            <Button label="Voltar" variant="secondary" onPress={() => router.back()} />
          </View>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <EditProfileForm profile={profile} />
    </Screen>
  );
}
