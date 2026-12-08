import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { MechanicLinksListState } from '@/features/mechanic-links';
import { ApiError, listMechanicLinks, type MechanicLink } from '@/services/api';
import { useAppTheme } from '@/theme';

import {
  collectGrantedVehicles,
  linkedVehicleTitle,
  listActiveMechanicClientGroups,
} from '../lib/grantedVehicles';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Mechanic vehicles tab (ATP-61): granted vehicles only, grouped by client.
 */
export function MechanicLinkedVehiclesScreen() {
  const theme = useAppTheme();
  const { profileStatus, isMockProfile, refreshProfile } = useAuth();
  const [links, setLinks] = useState<MechanicLink[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const groups = useMemo(() => listActiveMechanicClientGroups(links), [links]);
  const granted = useMemo(() => collectGrantedVehicles(links), [links]);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoadState('loading');
    setLoadError(null);
    try {
      const next = await listMechanicLinks();
      if (requestId !== requestIdRef.current) return;
      setLinks(next);
      setLoadState('ready');
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setLoadError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Falha ao carregar veículos vinculados.'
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

  return (
    <Screen scroll testID="mechanic-linked-vehicles-screen">
      <View style={{ gap: theme.spacing[20], paddingVertical: theme.spacing[16] }}>
        <View style={{ gap: theme.spacing[8] }}>
          <Text variant="title">Veículos liberados</Text>
          <Text variant="body" color="secondary">
            Somente veículos concedidos pelos clientes com vínculo ativo.
          </Text>
        </View>

        {isMockProfile ? (
          <MechanicLinksListState
            kind="error"
            message="Mock API ativo — sincronize o perfil com a API real para ver veículos liberados."
            onRetry={() => void refreshProfile()}
          />
        ) : null}

        {!isMockProfile && loadState === 'loading' ? (
          <MechanicLinksListState kind="loading" label="Carregando veículos…" />
        ) : null}

        {!isMockProfile && loadState === 'error' && loadError ? (
          <MechanicLinksListState kind="error" message={loadError} onRetry={() => void reload()} />
        ) : null}

        {!isMockProfile && loadState === 'ready' && granted.length === 0 ? (
          <MechanicLinksListState
            kind="empty"
            title="Nenhum veículo liberado"
            message="Peça ao proprietário para aprovar o vínculo e conceder acesso aos veículos."
          />
        ) : null}

        {!isMockProfile && loadState === 'ready'
          ? groups.map((group) => (
              <Card key={group.linkId} elevated>
                <View style={{ gap: theme.spacing[12] }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      gap: theme.spacing[8],
                      alignItems: 'center',
                    }}
                  >
                    <Text variant="subtitle" style={{ flex: 1 }}>
                      {group.ownerName}
                    </Text>
                    <Badge label="Ativo" tone="success" />
                  </View>

                  {group.vehicles.length === 0 ? (
                    <Text variant="body" color="secondary">
                      Nenhum veículo liberado neste vínculo.
                    </Text>
                  ) : (
                    group.vehicles.map((vehicle) => (
                      <View key={vehicle.id} style={{ gap: theme.spacing[8] }}>
                        <Text variant="body">
                          {linkedVehicleTitle(vehicle)}
                          {vehicle.year ? ` · ${vehicle.year}` : ''}
                        </Text>
                        {vehicle.licensePlate ? (
                          <Text variant="caption" color="secondary">
                            Placa {vehicle.licensePlate.toUpperCase()}
                          </Text>
                        ) : null}
                        <Button
                          label="Abrir"
                          variant="secondary"
                          onPress={() =>
                            router.push({
                              pathname: '/vehicles/[vehicleId]',
                              params: { vehicleId: vehicle.id },
                            })
                          }
                        />
                      </View>
                    ))
                  )}
                </View>
              </Card>
            ))
          : null}
      </View>
    </Screen>
  );
}
