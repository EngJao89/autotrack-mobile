import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import {
  ApiError,
  createMechanicInvite,
  listMechanicLinks,
  type MechanicInvite,
  type MechanicLink,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import { InviteCodePanel } from '../components/InviteCodePanel';
import { MechanicLinkCard } from '../components/MechanicLinkCard';
import { MechanicLinksListState } from '../components/MechanicLinksListState';
import { sortMechanicLinks } from '../lib/status';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Owner hub for mechanic links (ATP-60): generate invite, review pending, open details.
 * Flow without a mechanic stays unchanged — this screen is opt-in from the profile.
 */
export function OwnerMechanicLinksScreen() {
  const theme = useAppTheme();
  const { profileStatus, isMockProfile, refreshProfile } = useAuth();
  const [links, setLinks] = useState<MechanicLink[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [invite, setInvite] = useState<MechanicInvite | null>(null);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoadState('loading');
    setLoadError(null);
    try {
      const next = await listMechanicLinks();
      if (requestId !== requestIdRef.current) return;
      setLinks(sortMechanicLinks(next));
      setLoadState('ready');
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setLoadError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Falha ao carregar vínculos.'
      );
      setLoadState('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (profileStatus !== 'ready' || isMockProfile) return;
      void reload();
      return () => {
        requestIdRef.current += 1;
      };
    }, [profileStatus, isMockProfile, reload])
  );

  const pendingCount = useMemo(
    () => links.filter((link) => link.status === 'PENDING' && link.myRole === 'OWNER').length,
    [links]
  );

  const onCreateInvite = async () => {
    if (creatingInvite) return;
    setCreatingInvite(true);
    setInviteError(null);
    try {
      const created = await createMechanicInvite();
      setInvite(created);
    } catch (error) {
      setInviteError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível gerar o convite.'
      );
    } finally {
      setCreatingInvite(false);
    }
  };

  const header = (
    <View style={{ gap: theme.spacing[8], marginBottom: theme.spacing[16] }}>
      <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
      <Text variant="title">Mecânicos vinculados</Text>
      <Text variant="body" color="secondary">
        Gere um código, aprove solicitações e escolha quais veículos o mecânico pode atender.
      </Text>
    </View>
  );

  if (isMockProfile) {
    return (
      <Screen scroll>
        {header}
        <MechanicLinksListState
          kind="error"
          message="Mock API ativo — vínculos precisam da API real. Desligue EXPO_PUBLIC_API_MOCK e sincronize o perfil."
          onRetry={() => void refreshProfile()}
        />
      </Screen>
    );
  }

  if (profileStatus === 'loading' || profileStatus === 'idle') {
    return (
      <Screen>
        {header}
        <MechanicLinksListState kind="loading" />
      </Screen>
    );
  }

  return (
    <Screen scroll testID="owner-mechanic-links-screen">
      {header}

      <View style={{ gap: theme.spacing[16] }}>
        <Button
          label="Gerar código de convite"
          onPress={() => void onCreateInvite()}
          loading={creatingInvite}
          disabled={creatingInvite}
          testID="create-mechanic-invite"
        />
        {inviteError ? (
          <Text variant="caption" color="error" accessibilityLiveRegion="polite">
            {inviteError}
          </Text>
        ) : null}
        {invite ? (
          <InviteCodePanel
            code={invite.code}
            expiresAt={invite.expiresAt}
            onDismiss={() => setInvite(null)}
          />
        ) : null}

        {pendingCount > 0 ? (
          <Text variant="caption" color="brand">
            {pendingCount === 1
              ? '1 solicitação aguardando aprovação.'
              : `${pendingCount} solicitações aguardando aprovação.`}
          </Text>
        ) : null}

        {loadState === 'loading' ? <MechanicLinksListState kind="loading" /> : null}
        {loadState === 'error' && loadError ? (
          <MechanicLinksListState kind="error" message={loadError} onRetry={() => void reload()} />
        ) : null}
        {loadState === 'ready' && links.length === 0 ? (
          <MechanicLinksListState
            kind="empty"
            title="Nenhum vínculo ainda"
            message="Sem mecânico vinculado, o app continua só com os seus veículos e reparos. Gere um código quando quiser autorizar alguém."
          />
        ) : null}
        {loadState === 'ready'
          ? links.map((link) => (
              <MechanicLinkCard
                key={link.id}
                link={link}
                onOpen={(item) =>
                  router.push({
                    pathname: '/profile/links/[id]',
                    params: { id: item.id },
                  })
                }
              />
            ))
          : null}
      </View>
    </Screen>
  );
}
