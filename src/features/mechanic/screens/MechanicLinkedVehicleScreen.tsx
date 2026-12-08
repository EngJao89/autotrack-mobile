import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, View } from 'react-native';

import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { CreateEstimateForm, EstimateCard, EstimateDetail } from '@/features/estimates';
import {
  CreateRepairForm,
  EditRepairForm,
  RepairCard,
  RepairDetail,
  normalizeStatus,
} from '@/features/home';
import {
  buildActorDirectory,
  resolveActorLabel,
  wasUpdatedByMechanic,
  type ActorDirectory,
} from '@/features/mechanic-links';
import {
  MaintenanceCard,
  buildMaintenanceHistory,
  toMaintenanceHistoryCard,
} from '@/features/maintenance';
import {
  createVehicleMaintenance,
  createVehicleRepairEstimate,
  listMechanicLinks,
  listVehicleMaintenances,
  listVehicleRepairEstimates,
  updateMaintenance,
  updateRepairEstimate,
  type CreateMaintenanceInput,
  type CreateRepairEstimateInput,
  type Maintenance,
  type MaintenanceStatus,
  type RepairEstimate,
  type RepairEstimateStatus,
  type UpdateMaintenanceInput,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import {
  ACCESS_REVOKED_MESSAGE,
  LINK_SCOPE_EMPTY_MESSAGE,
  isAccessRevokedError,
  messageForMechanicAccessError,
} from '../lib/access';
import {
  findGrantedVehicle,
  linkedVehicleTitle,
  type LinkedVehicleRef,
} from '../lib/grantedVehicles';

type LoadState = 'idle' | 'loading' | 'ready' | 'error' | 'revoked';
type SheetMode = 'none' | 'repair' | 'edit' | 'detail' | 'estimate' | 'estimate-detail';

function paramId(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return null;
}

/**
 * Linked-vehicle workspace for mechanics (ATP-61).
 * Shows only grant-scoped vehicle fields + maintenance history / open repairs / estimates.
 * Never loads the owner vehicle DTO (avoids extra PII).
 */
export function MechanicLinkedVehicleScreen() {
  const theme = useAppTheme();
  const params = useLocalSearchParams<{ vehicleId?: string | string[] }>();
  const vehicleId = paramId(params.vehicleId);
  const { profile, profileStatus, isMockProfile } = useAuth();

  const [vehicle, setVehicle] = useState<LinkedVehicleRef | null>(null);
  const [openRepairs, setOpenRepairs] = useState<Maintenance[]>([]);
  const [history, setHistory] = useState<Maintenance[]>([]);
  const [estimates, setEstimates] = useState<RepairEstimate[]>([]);
  const [actors, setActors] = useState<ActorDirectory>(() => buildActorDirectory(null, []));
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetMode>('none');
  const [selectedRepair, setSelectedRepair] = useState<Maintenance | null>(null);
  const [selectedEstimate, setSelectedEstimate] = useState<RepairEstimate | null>(null);
  const [mutating, setMutating] = useState(false);
  const requestIdRef = useRef(0);

  const clearLocal = useCallback(() => {
    setOpenRepairs([]);
    setHistory([]);
    setEstimates([]);
    setSelectedRepair(null);
    setSelectedEstimate(null);
    setSheet('none');
    setVehicle(null);
  }, []);

  const reload = useCallback(async () => {
    if (!vehicleId) {
      setLoadError('Veículo não encontrado.');
      setLoadState('error');
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoadState('loading');
    setLoadError(null);

    try {
      const links = await listMechanicLinks();
      if (requestId !== requestIdRef.current) return;

      const granted = findGrantedVehicle(links, vehicleId);
      if (!granted) {
        clearLocal();
        setLoadError(ACCESS_REVOKED_MESSAGE);
        setLoadState('revoked');
        return;
      }

      const [maintenances, nextEstimates] = await Promise.all([
        listVehicleMaintenances(vehicleId),
        listVehicleRepairEstimates(vehicleId).catch((error) => {
          if (isAccessRevokedError(error)) throw error;
          return [] as RepairEstimate[];
        }),
      ]);

      if (requestId !== requestIdRef.current) return;

      const normalized = maintenances.map((item) => ({
        ...item,
        status: normalizeStatus(item.status),
      }));
      const completed = buildMaintenanceHistory(normalized);
      const open = normalized
        .filter((item) => item.status !== 'DONE')
        .sort((a, b) => Date.parse(b.serviceDate) - Date.parse(a.serviceDate));

      setVehicle(granted);
      setOpenRepairs(open);
      setHistory(completed);
      setEstimates(nextEstimates);
      setActors(buildActorDirectory(profile?.id ?? null, links));
      setLoadState('ready');
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      if (isAccessRevokedError(error)) {
        clearLocal();
        setLoadError(ACCESS_REVOKED_MESSAGE);
        setLoadState('revoked');
        return;
      }
      setLoadError(messageForMechanicAccessError(error, 'Falha ao carregar o veículo vinculado.'));
      setLoadState('error');
    }
  }, [clearLocal, profile, vehicleId]);

  useFocusEffect(
    useCallback(() => {
      if (profileStatus !== 'ready' || isMockProfile) return;
      void reload();
      return () => {
        requestIdRef.current += 1;
      };
    }, [profileStatus, isMockProfile, reload])
  );

  const historyCards = useMemo(
    () =>
      history.map((item) =>
        toMaintenanceHistoryCard(item, vehicle ?? undefined, {
          createdByLabel: resolveActorLabel(item.createdById, actors),
          updatedByLabel: resolveActorLabel(item.updatedById, actors),
        })
      ),
    [actors, history, vehicle]
  );

  const handleMutationError = (error: unknown, fallback: string) => {
    if (isAccessRevokedError(error)) {
      clearLocal();
      setLoadError(ACCESS_REVOKED_MESSAGE);
      setLoadState('revoked');
      return;
    }
    setLoadError(messageForMechanicAccessError(error, fallback));
  };

  const onChangeStatus = async (item: Maintenance, next: MaintenanceStatus) => {
    if (mutating) return;
    setMutating(true);
    try {
      await updateMaintenance(item.id, { status: next });
      await reload();
    } catch (error) {
      handleMutationError(error, 'Não foi possível atualizar o estado do reparo.');
    } finally {
      setMutating(false);
    }
  };

  const onCreateRepair = async (_vehicleId: string, body: CreateMaintenanceInput) => {
    if (!vehicleId) return;
    setMutating(true);
    try {
      await createVehicleMaintenance(vehicleId, body);
      setSheet('none');
      await reload();
    } catch (error) {
      handleMutationError(error, 'Não foi possível criar o reparo.');
      throw error instanceof Error ? error : new Error('Não foi possível criar o reparo.');
    } finally {
      setMutating(false);
    }
  };

  const onUpdateRepair = async (body: UpdateMaintenanceInput) => {
    if (!selectedRepair) return;
    setMutating(true);
    try {
      const updated = await updateMaintenance(selectedRepair.id, body);
      const normalized = { ...updated, status: normalizeStatus(updated.status) };
      setSelectedRepair(normalized);
      setSheet('detail');
      await reload();
    } catch (error) {
      handleMutationError(error, 'Não foi possível atualizar o reparo.');
      throw error instanceof Error ? error : new Error('Não foi possível atualizar o reparo.');
    } finally {
      setMutating(false);
    }
  };

  const onCreateEstimate = async (_vehicleId: string, body: CreateRepairEstimateInput) => {
    if (!vehicleId) return;
    setMutating(true);
    try {
      await createVehicleRepairEstimate(vehicleId, body);
      setSheet('none');
      await reload();
    } catch (error) {
      handleMutationError(error, 'Não foi possível criar o orçamento.');
      throw error instanceof Error ? error : new Error('Não foi possível criar o orçamento.');
    } finally {
      setMutating(false);
    }
  };

  const onChangeEstimateStatus = async (next: RepairEstimateStatus) => {
    if (!selectedEstimate || mutating) return;
    setMutating(true);
    try {
      const updated = await updateRepairEstimate(selectedEstimate.id, { status: next });
      setSelectedEstimate(updated);
      await reload();
    } catch (error) {
      handleMutationError(error, 'Não foi possível atualizar o orçamento.');
    } finally {
      setMutating(false);
    }
  };

  return (
    <Screen scroll testID="mechanic-linked-vehicle-screen">
      <View style={{ gap: theme.spacing[20], paddingVertical: theme.spacing[16] }}>
        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />

        {loadState === 'loading' ? <Loading label="Carregando veículo…" /> : null}

        {loadState === 'error' || loadState === 'revoked' ? (
          <Card>
            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
                {loadError ?? ACCESS_REVOKED_MESSAGE}
              </Text>
              {loadState === 'error' ? (
                <Button label="Tentar novamente" onPress={() => void reload()} />
              ) : null}
              <Button
                label="Voltar à oficina"
                variant="secondary"
                onPress={() => router.replace('/')}
              />
            </View>
          </Card>
        ) : null}

        {loadState === 'ready' && vehicle ? (
          <>
            <View style={{ gap: theme.spacing[4] }}>
              <Text variant="caption" color="brand" weight="semibold">
                Cliente: {vehicle.ownerName}
              </Text>
              <Text variant="title">{linkedVehicleTitle(vehicle)}</Text>
              <Text variant="body" color="secondary">
                {vehicle.year}
                {vehicle.licensePlate ? ` · ${vehicle.licensePlate.toUpperCase()}` : ''}
              </Text>
              <Text variant="caption" color="secondary">
                Dados limitados ao escopo do vínculo — sem informações pessoais extras do
                proprietário.
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing[8],
              }}
            >
              <Button label="Novo reparo" onPress={() => setSheet('repair')} />
              <Button
                label="Novo orçamento"
                variant="secondary"
                onPress={() => setSheet('estimate')}
              />
            </View>

            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">Reparos abertos</Text>
              {openRepairs.length === 0 ? (
                <Card>
                  <Text variant="body" color="secondary">
                    Nenhum reparo em andamento neste veículo.
                  </Text>
                </Card>
              ) : (
                openRepairs.map((item) => (
                  <RepairCard
                    key={item.id}
                    item={item}
                    vehicle={vehicle}
                    showVehicle={false}
                    busy={mutating}
                    updatedByLabel={resolveActorLabel(item.updatedById, actors)}
                    mechanicUpdated={wasUpdatedByMechanic(item.updatedById, actors)}
                    onOpen={(repair) => {
                      setSelectedRepair(repair);
                      setSheet('detail');
                    }}
                    onChangeStatus={(repair, next) => void onChangeStatus(repair, next)}
                  />
                ))
              )}
            </View>

            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">Orçamentos</Text>
              {estimates.length === 0 ? (
                <Card>
                  <Text variant="body" color="secondary">
                    Nenhum orçamento para este veículo.
                  </Text>
                </Card>
              ) : (
                estimates.map((item) => (
                  <EstimateCard
                    key={item.id}
                    item={item}
                    vehicle={vehicle}
                    showVehicle={false}
                    busy={mutating}
                    onOpen={(estimate) => {
                      setSelectedEstimate(estimate);
                      setSheet('estimate-detail');
                    }}
                  />
                ))
              )}
            </View>

            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="subtitle">Histórico de manutenções</Text>
              {historyCards.length === 0 ? (
                <Card>
                  <View style={{ gap: theme.spacing[8] }}>
                    <Text variant="subtitle">Sem histórico</Text>
                    <Text variant="body" color="secondary">
                      Quando reparos forem concluídos neste veículo, eles aparecem aqui.
                    </Text>
                  </View>
                </Card>
              ) : (
                historyCards.map((card) => <MaintenanceCard key={card.id} item={card} />)
              )}
            </View>
          </>
        ) : null}

        {loadState === 'ready' && !vehicle ? (
          <Card>
            <Text variant="body" color="secondary">
              {LINK_SCOPE_EMPTY_MESSAGE}
            </Text>
          </Card>
        ) : null}
      </View>

      <Modal
        visible={sheet !== 'none'}
        animationType="slide"
        transparent
        onRequestClose={() => setSheet('none')}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        >
          <View
            style={{
              backgroundColor: theme.colors.background.canvas,
              borderTopLeftRadius: theme.radii.lg,
              borderTopRightRadius: theme.radii.lg,
              padding: theme.spacing[20],
              gap: theme.spacing[12],
              maxHeight: '90%',
            }}
          >
            {sheet === 'repair' && vehicle ? (
              <CreateRepairForm
                vehicles={[vehicle]}
                preferredVehicleId={vehicle.id}
                submitting={mutating}
                onSubmit={onCreateRepair}
                onCancel={() => setSheet('none')}
              />
            ) : null}

            {sheet === 'edit' && selectedRepair ? (
              <EditRepairForm
                item={selectedRepair}
                submitting={mutating}
                onSubmit={onUpdateRepair}
                onCancel={() => setSheet('detail')}
              />
            ) : null}

            {sheet === 'detail' && selectedRepair ? (
              <RepairDetail
                item={selectedRepair}
                vehicle={vehicle ?? undefined}
                createdByLabel={resolveActorLabel(selectedRepair.createdById, actors)}
                updatedByLabel={resolveActorLabel(selectedRepair.updatedById, actors)}
                onEdit={() => setSheet('edit')}
                onClose={() => setSheet('none')}
              />
            ) : null}

            {sheet === 'estimate' && vehicle ? (
              <CreateEstimateForm
                vehicles={[vehicle]}
                preferredVehicleId={vehicle.id}
                submitting={mutating}
                onSubmit={onCreateEstimate}
                onCancel={() => setSheet('none')}
              />
            ) : null}

            {sheet === 'estimate-detail' && selectedEstimate ? (
              <EstimateDetail
                estimate={selectedEstimate}
                vehicle={vehicle ?? undefined}
                busy={mutating}
                onChangeStatus={(next) => void onChangeEstimateStatus(next)}
                onClose={() => setSheet('none')}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
