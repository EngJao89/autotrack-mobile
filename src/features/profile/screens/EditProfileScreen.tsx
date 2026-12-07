import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { EditMechanicProfileForm } from '../components/EditMechanicProfileForm';
import { EditProfileForm } from '../components/EditProfileForm';
import { useMechanicProfile } from '../hooks/useMechanicProfile';

/**
 * Edit the authenticated profile (ATP-51 / ATP-59).
 * Owner → personal fields. Mechanic → professional profile create/edit.
 * Mock profiles are read-only: they have no server record to update.
 */
export function EditProfileScreen() {
  const theme = useAppTheme();
  const { profile, isMockProfile } = useAuth();
  const {
    status: mechanicStatus,
    mechanicProfile,
    error: mechanicError,
    refresh: refreshMechanicProfile,
    isMechanic,
  } = useMechanicProfile();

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

  if (!isMechanic) {
    return (
      <Screen scroll>
        <EditProfileForm profile={profile} />
      </Screen>
    );
  }

  if (mechanicStatus === 'idle' || mechanicStatus === 'loading') {
    return (
      <Screen>
        <Loading label="Carregando perfil profissional…" />
      </Screen>
    );
  }

  if (mechanicStatus === 'error') {
    return (
      <Screen scroll>
        <Card>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="subtitle">Perfil profissional indisponível</Text>
            <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
              {mechanicError ?? 'Não foi possível carregar o perfil profissional.'}
            </Text>
            <Button label="Tentar novamente" onPress={() => void refreshMechanicProfile()} />
            <Button label="Voltar" variant="secondary" onPress={() => router.back()} />
          </View>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <EditMechanicProfileForm
        identityKey={profile.firebaseUid}
        existing={mechanicStatus === 'ready' ? mechanicProfile : null}
      />
    </Screen>
  );
}
