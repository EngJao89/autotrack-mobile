import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { Badge, Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { IncompleteMechanicProfileCard } from '../components/IncompleteMechanicProfileCard';
import { MechanicProfessionalSection } from '../components/MechanicProfessionalSection';
import { PersonalDataSection } from '../components/PersonalDataSection';
import { ProfileFieldRow } from '../components/ProfileFieldRow';
import { ProfileHeader } from '../components/ProfileHeader';
import { useMechanicProfile } from '../hooks/useMechanicProfile';
import { useProfileAvatar, type AvatarPhase } from '../hooks/useProfileAvatar';

/** Status text under the avatar while the photo flow runs (ATP-52). */
function avatarStatusLabel(phase: AvatarPhase, progress: number): string | null {
  switch (phase) {
    case 'uploading':
      return `Enviando foto… ${progress}%`;
    case 'saving':
      return 'Salvando foto…';
    case 'removing':
      return 'Removendo foto…';
    default:
      return null;
  }
}

/**
 * Profile tab (ATP-50 / ATP-59).
 * Owner: personal data + CNH. Mechanic: professional profile (or incomplete CTA).
 * Shared header, account actions and masking; role-specific sections stay reusable.
 */
export function ProfileScreen() {
  const theme = useAppTheme();
  const { profile, profileStatus, profileError, isMockProfile, refreshProfile, signOut } =
    useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [revealSensitive, setRevealSensitive] = useState(false);
  const avatar = useProfileAvatar(profile);
  const {
    status: mechanicStatus,
    mechanicProfile,
    error: mechanicError,
    refresh: refreshMechanicProfile,
    isMechanic,
  } = useMechanicProfile();

  const onRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshProfile();
      if (isMechanic) {
        await refreshMechanicProfile();
      }
    } finally {
      setRefreshing(false);
    }
  };

  const onAvatarPress = () => {
    if (Platform.OS === 'web') {
      void avatar.pickFromLibrary();
      return;
    }
    Alert.alert('Foto de perfil', 'Escolha uma opção.', [
      { text: 'Escolher da galeria', onPress: () => void avatar.pickFromLibrary() },
      { text: 'Tirar foto', onPress: () => void avatar.takePhoto() },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  if (profileStatus === 'idle' || profileStatus === 'loading') {
    return (
      <Screen>
        <Loading label="Carregando perfil…" />
      </Screen>
    );
  }

  if (!profile || profileStatus === 'error') {
    return (
      <Screen scroll>
        <Card elevated>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="subtitle">Perfil indisponível</Text>
            <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
              {profileError ?? 'Não foi possível carregar seu perfil agora.'}
            </Text>
            <Button
              label="Tentar novamente"
              onPress={() => void onRefresh()}
              loading={refreshing}
              disabled={refreshing}
            />
          </View>
        </Card>
      </Screen>
    );
  }

  const editLabel = isMechanic ? 'Editar perfil profissional' : 'Editar perfil';
  const showMechanicLoading =
    isMechanic && !isMockProfile && (mechanicStatus === 'idle' || mechanicStatus === 'loading');

  return (
    <Screen scroll>
      <View style={{ gap: theme.spacing[20] }}>
        <ProfileHeader
          name={profile.name}
          email={profile.email}
          avatarUrl={profile.avatarUrl ?? null}
          onAvatarPress={onAvatarPress}
          onRemoveAvatar={
            profile.avatarUrl && !avatar.busy ? () => void avatar.removePhoto() : undefined
          }
          avatarDisabled={isMockProfile}
          avatarBusy={avatar.busy}
          avatarStatus={avatarStatusLabel(avatar.phase, avatar.progress)}
          onCancelAvatarUpload={avatar.phase === 'uploading' ? avatar.cancelUpload : undefined}
          avatarError={avatar.error}
        />

        {isMockProfile ? (
          <Card>
            <View style={{ gap: theme.spacing[8] }}>
              <Badge label="Mock API" tone="warning" />
              <Text variant="caption" color="secondary">
                Dados de exemplo do modo mock. Desligue EXPO_PUBLIC_API_MOCK para ver o perfil da
                API.
              </Text>
            </View>
          </Card>
        ) : null}

        {!isMechanic ? (
          <PersonalDataSection
            profile={profile}
            revealSensitive={revealSensitive}
            onToggleReveal={() => setRevealSensitive((value) => !value)}
          />
        ) : null}

        {isMechanic && isMockProfile ? (
          <Card elevated>
            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">Dados profissionais</Text>
              <ProfileFieldRow label="Papel" value="Mecânico" testID="field-role" />
              <Text variant="body" color="secondary">
                O perfil profissional do mecânico não está disponível no modo mock.
              </Text>
            </View>
          </Card>
        ) : null}

        {showMechanicLoading ? <Loading label="Carregando perfil profissional…" /> : null}

        {isMechanic && !isMockProfile && mechanicStatus === 'missing' ? (
          <IncompleteMechanicProfileCard />
        ) : null}

        {isMechanic && !isMockProfile && mechanicStatus === 'ready' && mechanicProfile ? (
          <MechanicProfessionalSection
            profile={mechanicProfile}
            revealSensitive={revealSensitive}
            onToggleReveal={() => setRevealSensitive((value) => !value)}
          />
        ) : null}

        {isMechanic && !isMockProfile && mechanicStatus === 'error' ? (
          <Card elevated>
            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">Perfil profissional indisponível</Text>
              <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
                {mechanicError ?? 'Não foi possível carregar o perfil profissional.'}
              </Text>
              <Button
                label="Tentar novamente"
                onPress={() => void refreshMechanicProfile()}
                loading={refreshing}
                disabled={refreshing}
              />
            </View>
          </Card>
        ) : null}

        <Card>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="subtitle">Conta</Text>
            <Button
              label="Atualizar perfil"
              variant="secondary"
              onPress={() => void onRefresh()}
              loading={refreshing}
              disabled={refreshing}
            />
            <Button
              label={editLabel}
              variant="secondary"
              onPress={() => router.push('/profile/edit')}
              testID="open-edit-profile"
            />
            {!profile.isMechanic ? (
              <Button
                label="Mecânicos vinculados"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/profile/links',
                  })
                }
                testID="open-mechanic-links"
              />
            ) : null}
            <Button
              label="Notificações"
              variant="secondary"
              onPress={() => router.push('/profile/notifications')}
              testID="open-notifications"
            />
            <Button
              label="Gerenciar conta"
              variant="secondary"
              onPress={() => router.push('/profile/account')}
              testID="open-manage-account"
            />
            <Button label="Sair" variant="destructive" onPress={() => void signOut()} />
          </View>
        </Card>
      </View>
    </Screen>
  );
}
