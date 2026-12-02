import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';

import { Badge, Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import {
  ApiError,
  acceptMechanicLink,
  addMechanicLinkVehicles,
  getMechanicLink,
  listVehicles,
  rejectMechanicLink,
  removeMechanicLinkVehicle,
  revokeMechanicLink,
  type MechanicLink,
  type Vehicle,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import {
  formatGrantedVehiclesSummary,
  mechanicLinkPartnerName,
  mechanicLinkStatusLabel,
  mechanicLinkStatusTone,
} from '../lib/status';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

function paramId(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value) && value[0]) return value[0];
  return null;
}

/**
 * Shared detail for owner and mechanic (ATP-60).
 * Owner: accept/reject pending, grant/revoke vehicles, end link.
 * Mechanic: wait on pending, cancel/revoke.
 */
export function MechanicLinkDetailScreen() {
  const theme = useAppTheme();
  const { id: rawId } = useLocalSearchParams<{ id?: string | string[] }>();
  const linkId = paramId(rawId);
  const { profileStatus, isMockProfile } = useAuth();

  const [link, setLink] = useState<MechanicLink | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const reload = useCallback(async () => {
    if (!linkId) return;
    const requestId = ++requestIdRef.current;
    setLoadState('loading');
    setLoadError(null);
    try {
      const [nextLink, nextVehicles] = await Promise.all([
        getMechanicLink(linkId),
        listVehicles().catch(() => [] as Vehicle[]),
      ]);
      if (requestId !== requestIdRef.current) return;
      setLink(nextLink);
      setVehicles(nextVehicles);
      setSelectedVehicleIds(nextLink.vehicles.map((item) => item.id));
      setLoadState('ready');
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setLoadError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Falha ao carregar o vínculo.'
      );
      setLoadState('error');
    }
  }, [linkId]);

  useFocusEffect(
    useCallback(() => {
      if (!linkId || profileStatus !== 'ready' || isMockProfile) return;
      void reload();
      return () => {
        requestIdRef.current += 1;
      };
    }, [linkId, profileStatus, isMockProfile, reload])
  );

  const grantedIds = useMemo(() => new Set(link?.vehicles.map((item) => item.id) ?? []), [link]);

  const ownerVehicles = useMemo(() => {
    if (!link || link.myRole !== 'OWNER') return [];
    return vehicles;
  }, [link, vehicles]);

  const toggleVehicle = (vehicleId: string) => {
    setSelectedVehicleIds((current) =>
      current.includes(vehicleId)
        ? current.filter((id) => id !== vehicleId)
        : [...current, vehicleId]
    );
  };

  const runAction = async (action: () => Promise<unknown>) => {
    if (mutating) return;
    setMutating(true);
    setActionError(null);
    try {
      await action();
      await reload();
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível concluir a ação.'
      );
    } finally {
      setMutating(false);
    }
  };

  const confirmRevoke = () => {
    const message = 'O acesso aos veículos é cortado na hora. O histórico do vínculo é preservado.';
    if (Platform.OS === 'web') {
      void runAction(async () => {
        if (!linkId) return;
        await revokeMechanicLink(linkId);
      });
      return;
    }
    Alert.alert('Encerrar vínculo', message, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Encerrar',
        style: 'destructive',
        onPress: () =>
          void runAction(async () => {
            if (!linkId) return;
            await revokeMechanicLink(linkId);
          }),
      },
    ]);
  };

  if (!linkId) {
    return (
      <Screen>
        <Text variant="body" color="secondary">
          Vínculo não encontrado.
        </Text>
        <Button label="Voltar" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (loadState === 'loading' || profileStatus === 'loading') {
    return (
      <Screen>
        <Loading label="Carregando vínculo…" />
      </Screen>
    );
  }

  if (loadState === 'error' || !link) {
    return (
      <Screen scroll>
        <Card>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="body" color="secondary">
              {loadError ?? 'Vínculo indisponível.'}
            </Text>
            <Button label="Tentar novamente" onPress={() => void reload()} />
            <Button label="Voltar" variant="secondary" onPress={() => router.back()} />
          </View>
        </Card>
      </Screen>
    );
  }

  const partner = mechanicLinkPartnerName(link);
  const isOwner = link.myRole === 'OWNER';
  const isPending = link.status === 'PENDING';
  const isActive = link.status === 'ACTIVE';
  const canEnd = link.status === 'PENDING' || link.status === 'ACTIVE';

  return (
    <Screen scroll testID="mechanic-link-detail-screen">
      <View style={{ gap: theme.spacing[20] }}>
        <View style={{ gap: theme.spacing[8] }}>
          <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              gap: theme.spacing[8],
              alignItems: 'flex-start',
            }}
          >
            <Text variant="title" style={{ flex: 1 }}>
              {partner}
            </Text>
            <Badge
              label={mechanicLinkStatusLabel(link.status)}
              tone={mechanicLinkStatusTone(link.status)}
            />
          </View>
          <Text variant="body" color="secondary">
            {isOwner
              ? 'Gerencie a aprovação e os veículos liberados para este mecânico.'
              : 'Acompanhe o status do vínculo com o proprietário.'}
          </Text>
        </View>

        <Card elevated>
          <View style={{ gap: theme.spacing[8] }}>
            <Text variant="subtitle">Veículos</Text>
            <Text variant="body" color="secondary">
              {formatGrantedVehiclesSummary(link)}
            </Text>
            {link.vehicles.map((vehicle) => (
              <View
                key={vehicle.id}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: theme.spacing[8],
                  alignItems: 'center',
                }}
              >
                <Text variant="body" style={{ flex: 1 }}>
                  {vehicle.brand} {vehicle.model}
                  {vehicle.year ? ` · ${vehicle.year}` : ''}
                </Text>
                {isOwner && isActive ? (
                  <Button
                    label="Retirar"
                    variant="ghost"
                    disabled={mutating}
                    onPress={() =>
                      void runAction(async () => {
                        await removeMechanicLinkVehicle(link.id, vehicle.id);
                      })
                    }
                  />
                ) : null}
              </View>
            ))}
          </View>
        </Card>

        {isOwner && (isPending || isActive) ? (
          <Card>
            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">
                {isPending ? 'Escolher veículos para aprovar' : 'Conceder mais veículos'}
              </Text>
              {ownerVehicles.length === 0 ? (
                <Text variant="body" color="secondary">
                  Cadastre um veículo próprio antes de conceder acesso.
                </Text>
              ) : (
                ownerVehicles.map((vehicle) => {
                  const selected = selectedVehicleIds.includes(vehicle.id);
                  const alreadyGranted = grantedIds.has(vehicle.id);
                  return (
                    <Pressable
                      key={vehicle.id}
                      onPress={() => {
                        if (isPending || !alreadyGranted) toggleVehicle(vehicle.id);
                      }}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      style={{
                        padding: theme.spacing[12],
                        borderRadius: theme.radii.md,
                        borderWidth: 1,
                        borderColor: selected
                          ? theme.colors.brand.primary
                          : theme.colors.border.default,
                        backgroundColor: selected
                          ? theme.colors.background.canvas
                          : theme.colors.background.surface,
                        opacity: isActive && alreadyGranted ? 0.55 : 1,
                      }}
                    >
                      <Text variant="body">
                        {vehicle.brand} {vehicle.model}
                        {vehicle.year ? ` · ${vehicle.year}` : ''}
                      </Text>
                      {isActive && alreadyGranted ? (
                        <Text variant="caption" color="secondary">
                          Já concedido
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })
              )}

              {isPending ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] }}>
                  <Button
                    label="Aprovar vínculo"
                    disabled={mutating || selectedVehicleIds.length === 0}
                    loading={mutating}
                    onPress={() =>
                      void runAction(async () => {
                        await acceptMechanicLink(link.id, { vehicleIds: selectedVehicleIds });
                      })
                    }
                  />
                  <Button
                    label="Recusar"
                    variant="destructive"
                    disabled={mutating}
                    onPress={() =>
                      void runAction(async () => {
                        await rejectMechanicLink(link.id);
                      })
                    }
                  />
                </View>
              ) : null}

              {isActive ? (
                <Button
                  label="Adicionar selecionados"
                  disabled={
                    mutating || selectedVehicleIds.filter((id) => !grantedIds.has(id)).length === 0
                  }
                  loading={mutating}
                  onPress={() =>
                    void runAction(async () => {
                      const vehicleIds = selectedVehicleIds.filter((id) => !grantedIds.has(id));
                      await addMechanicLinkVehicles(link.id, { vehicleIds });
                    })
                  }
                />
              ) : null}
            </View>
          </Card>
        ) : null}

        {actionError ? (
          <Text variant="caption" color="error" accessibilityLiveRegion="polite">
            {actionError}
          </Text>
        ) : null}

        {canEnd ? (
          <Button
            label={isPending && !isOwner ? 'Cancelar solicitação' : 'Encerrar vínculo'}
            variant="destructive"
            disabled={mutating}
            onPress={confirmRevoke}
          />
        ) : null}
      </View>
    </Screen>
  );
}
