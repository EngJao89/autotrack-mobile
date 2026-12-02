import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';

import { Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import {
  ApiError,
  listMechanicLinks,
  requestMechanicLink,
  type MechanicLink,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import { MechanicLinkCard } from '../components/MechanicLinkCard';
import { MechanicLinksListState } from '../components/MechanicLinksListState';
import { RedeemInviteForm } from '../components/RedeemInviteForm';
import { sortMechanicLinks } from '../lib/status';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Mechanic home content (ATP-60): redeem invite + list owner links.
 * Preserves empty state when there is no active link yet.
 */
export function MechanicLinksHomeScreen() {
  const theme = useAppTheme();
  const { profile, profileStatus, isMockProfile, refreshProfile } = useAuth();
  const [links, setLinks] = useState<MechanicLink[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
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

  const onRedeem = async (inviteCode: string) => {
    if (redeeming) return;
    setRedeeming(true);
    setRedeemError(null);
    try {
      const created = await requestMechanicLink({ inviteCode });
      await reload();
      router.push({ pathname: '/profile/links/[id]', params: { id: created.id } });
    } catch (error) {
      setRedeemError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível solicitar o vínculo.'
      );
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <Screen scroll testID="mechanic-home-screen">
      <View style={{ gap: theme.spacing[20], paddingVertical: theme.spacing[16] }}>
        <View style={{ gap: theme.spacing[8] }}>
          <Text variant="caption" color="brand" weight="semibold">
            Conta de mecânico
          </Text>
          <Text variant="title">Olá{profile?.name ? `, ${profile.name}` : ''}</Text>
          <Text variant="body" color="secondary">
            Use o código do proprietário para solicitar acesso. Depois da aprovação, você registra
            serviços nos veículos liberados.
          </Text>
        </View>

        {isMockProfile ? (
          <MechanicLinksListState
            kind="error"
            message="Mock API ativo — vínculos precisam da API real. Desligue EXPO_PUBLIC_API_MOCK e sincronize o perfil."
            onRetry={() => void refreshProfile()}
          />
        ) : (
          <>
            <RedeemInviteForm
              submitting={redeeming}
              error={redeemError}
              onSubmit={(code) => void onRedeem(code)}
            />

            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">Seus vínculos</Text>
              {loadState === 'loading' ? <MechanicLinksListState kind="loading" /> : null}
              {loadState === 'error' && loadError ? (
                <MechanicLinksListState
                  kind="error"
                  message={loadError}
                  onRetry={() => void reload()}
                />
              ) : null}
              {loadState === 'ready' && links.length === 0 ? (
                <MechanicLinksListState
                  kind="empty"
                  title="Nenhum vínculo"
                  message="Quando um proprietário te enviar um código e aprovar a solicitação, o vínculo aparece aqui."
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
          </>
        )}
      </View>
    </Screen>
  );
}
