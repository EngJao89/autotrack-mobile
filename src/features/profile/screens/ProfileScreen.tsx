import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Badge, Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { ProfileFieldRow } from '../components/ProfileFieldRow';
import { ProfileHeader } from '../components/ProfileHeader';
import {
  displayOrFallback,
  documentLabel,
  formatDocument,
  formatPhone,
  maskSensitive,
  PROFILE_FALLBACK,
} from '../lib/format';

/**
 * Profile tab (ATP-50).
 * Data comes from the session slice (`useAuth().profile`), loaded from the API through the shared
 * Axios client and cleared on logout / identity switch. Manual refresh uses `refreshProfile`.
 * Editing lives in `EditProfileScreen` (ATP-51); account management (privacy, deletion) in `ManageAccountScreen` (ATP-53).
 */
export function ProfileScreen() {
  const theme = useAppTheme();
  const { profile, profileStatus, profileError, isMockProfile, refreshProfile, signOut } =
    useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [revealSensitive, setRevealSensitive] = useState(false);

  const onRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setRefreshing(false);
    }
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

  // The API returns document/CNH as digits and phone as E.164 (ATP-49): format, then mask.
  const formattedDocument = formatDocument(profile.document);
  const maskedDocument = maskSensitive(formattedDocument);
  const maskedCnh = maskSensitive(profile.cnh);

  return (
    <Screen scroll>
      <View style={{ gap: theme.spacing[20] }}>
        <ProfileHeader name={profile.name} email={profile.email} />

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

        <Card elevated>
          <View style={{ gap: theme.spacing[16] }}>
            <Text variant="subtitle">Dados pessoais</Text>

            <ProfileFieldRow
              label="Telefone"
              value={displayOrFallback(formatPhone(profile.phone))}
              testID="field-phone"
            />

            <ProfileFieldRow
              label={documentLabel(profile.documentType)}
              value={
                revealSensitive
                  ? displayOrFallback(formattedDocument)
                  : (maskedDocument ?? PROFILE_FALLBACK)
              }
              testID="field-document"
            />

            <ProfileFieldRow
              label="CNH"
              value={
                revealSensitive ? displayOrFallback(profile.cnh) : (maskedCnh ?? PROFILE_FALLBACK)
              }
              testID="field-cnh"
            />

            {maskedDocument || maskedCnh ? (
              <Button
                label={revealSensitive ? 'Ocultar documento e CNH' : 'Mostrar documento e CNH'}
                variant="ghost"
                onPress={() => setRevealSensitive((value) => !value)}
                accessibilityLabel={
                  revealSensitive ? 'Ocultar documento e CNH' : 'Mostrar documento e CNH'
                }
              />
            ) : null}
          </View>
        </Card>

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
              label="Editar perfil"
              variant="secondary"
              onPress={() => router.push('/profile/edit')}
              testID="open-edit-profile"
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
