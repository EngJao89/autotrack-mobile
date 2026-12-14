import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Badge, Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import { CreateEstimateForm, EstimateCard, EstimateDetail } from '@/features/estimates';
import {
  CreateRepairForm,
  EditRepairForm,
  KANBAN_COLUMNS,
  RepairCard,
  RepairDetail,
  SummaryRow,
  VehiclePicker,
  countByStatus,
  groupByStatus,
  normalizeStatus,
  statusLabel,
} from '@/features/home';
import {
  MechanicLinkCard,
  MechanicLinksListState,
  RedeemInviteForm,
  buildActorDirectory,
  resolveActorLabel,
  sortMechanicLinks,
  wasUpdatedByMechanic,
  type ActorDirectory,
} from '@/features/mechanic-links';
import {
  NotificationBellButton,
  useNotificationDrivenReload,
  usePendingNotificationSheet,
} from '@/features/notifications';
import {
  ApiError,
  createVehicleMaintenance,
  createVehicleRepairEstimate,
  getMaintenance,
  getRepairEstimate,
  listMaintenances,
  listMechanicLinks,
  listRepairEstimates,
  requestMechanicLink,
  updateMaintenance,
  updateRepairEstimate,
  type CreateMaintenanceInput,
  type CreateRepairEstimateInput,
  type Maintenance,
  type MaintenanceStatus,
  type MechanicLink,
  type RepairEstimate,
  type RepairEstimateStatus,
  type UpdateMaintenanceInput,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import {
  ACCESS_REVOKED_MESSAGE,
  isAccessRevokedError,
  messageForMechanicAccessError,
} from '../lib/access';
import {
  collectGrantedVehicles,
  linkedVehicleTitle,
  listActiveMechanicClientGroups,
  listPendingMechanicSolicitations,
  type LinkedVehicleRef,
} from '../lib/grantedVehicles';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';
type SheetMode = 'none' | 'repair' | 'edit' | 'detail' | 'estimate' | 'estimate-detail';

/**
 * Mechanic home (ATP-61): pending solicitations, linked clients/vehicles,
 * repair kanban, service value/notes updates, and estimates on granted vehicles.
 */
export function MechanicDashboardScreen() {
  const theme = useAppTheme();
  const { profile, profileStatus, isMockProfile, refreshProfile } = useAuth();

  const [links, setLinks] = useState<MechanicLink[]>([]);
  const [repairs, setRepairs] = useState<Maintenance[]>([]);
  const [estimates, setEstimates] = useState<RepairEstimate[]>([]);
  const [actors, setActors] = useState<ActorDirectory>(() => buildActorDirectory(null, []));
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<MaintenanceStatus>('TODO');
  const [sheet, setSheet] = useState<SheetMode>('none');
  const [selectedRepair, setSelectedRepair] = useState<Maintenance | null>(null);
  const [selectedEstimate, setSelectedEstimate] = useState<RepairEstimate | null>(null);
  const [mutating, setMutating] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const grantedVehicles = useMemo(() => collectGrantedVehicles(links), [links]);
  const clientGroups = useMemo(() => listActiveMechanicClientGroups(links), [links]);
  const pendingLinks = useMemo(() => listPendingMechanicSolicitations(links), [links]);
  const vehicleMap = useMemo(
    () => new Map(grantedVehicles.map((vehicle) => [vehicle.id, vehicle])),
    [grantedVehicles]
  );

  const filteredRepairs = useMemo(() => {
    if (!selectedVehicleId) return repairs;
    return repairs.filter((item) => item.vehicleId === selectedVehicleId);
  }, [repairs, selectedVehicleId]);

  const filteredEstimates = useMemo(() => {
    if (!selectedVehicleId) return estimates;
    return estimates.filter((item) => item.vehicleId === selectedVehicleId);
  }, [estimates, selectedVehicleId]);

  const counts = useMemo(() => countByStatus(filteredRepairs), [filteredRepairs]);
  const groups = useMemo(() => groupByStatus(filteredRepairs), [filteredRepairs]);
  const columnItems = groups[activeColumn];

  const clearScopedCache = useCallback((reason?: string) => {
    setRepairs([]);
    setEstimates([]);
    setSelectedRepair(null);
    setSelectedEstimate(null);
    setSelectedVehicleId(null);
    setSheet('none');
    if (reason) setAccessNotice(reason);
  }, []);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoadState('loading');
    setLoadError(null);
    try {
      const nextLinks = await listMechanicLinks();
      if (requestId !== requestIdRef.current) return;

      const granted = collectGrantedVehicles(nextLinks);
      const grantedIds = new Set(granted.map((item) => item.id));

      const [nextRepairs, nextEstimates] = await Promise.all([
        granted.length > 0
          ? listMaintenances().catch((error) => {
              if (isAccessRevokedError(error)) throw error;
              return [] as Maintenance[];
            })
          : Promise.resolve([] as Maintenance[]),
        granted.length > 0
          ? listRepairEstimates().catch((error) => {
              // Estimates may be unavailable on some API deploys — keep repairs usable.
              if (isAccessRevokedError(error)) throw error;
              return [] as RepairEstimate[];
            })
          : Promise.resolve([] as RepairEstimate[]),
      ]);

      if (requestId !== requestIdRef.current) return;

      const scopedRepairs = nextRepairs
        .filter((item) => grantedIds.has(item.vehicleId))
        .map((item) => ({ ...item, status: normalizeStatus(item.status) }));
      const scopedEstimates = nextEstimates.filter((item) => grantedIds.has(item.vehicleId));

      setLinks(sortMechanicLinks(nextLinks));
      setRepairs(scopedRepairs);
      setEstimates(scopedEstimates);
      setActors(buildActorDirectory(profile?.id ?? null, nextLinks));
      setLoadState('ready');

      setSelectedVehicleId((current) => {
        if (current && !grantedIds.has(current)) {
          setAccessNotice(ACCESS_REVOKED_MESSAGE);
          return null;
        }
        return current;
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      if (isAccessRevokedError(error)) {
        clearScopedCache(ACCESS_REVOKED_MESSAGE);
        setLinks([]);
        setLoadState('ready');
        return;
      }
      setLoadError(
        messageForMechanicAccessError(error, 'Falha ao carregar a oficina do mecânico.')
      );
      setLoadState('error');
    }
  }, [clearScopedCache, profile]);

  useFocusEffect(
    useCallback(() => {
      if (profileStatus !== 'ready' || isMockProfile) return;
      void reload();
      return () => {
        requestIdRef.current += 1;
      };
    }, [profileStatus, isMockProfile, reload])
  );

  const reloadFromPush = useCallback(() => {
    void reload();
  }, [reload]);

  useNotificationDrivenReload(reloadFromPush, profileStatus === 'ready' && !isMockProfile);

  const openMaintenanceFromNotification = useCallback((item: Maintenance) => {
    setSelectedRepair(item);
    setSheet('detail');
  }, []);

  const openEstimateFromNotification = useCallback((item: RepairEstimate) => {
    setSelectedEstimate(item);
    setSheet('estimate-detail');
  }, []);

  const fetchMaintenanceForNotification = useCallback(
    (id: string) =>
      getMaintenance(id).then((item) => ({ ...item, status: normalizeStatus(item.status) })),
    []
  );

  const fetchEstimateForNotification = useCallback((id: string) => getRepairEstimate(id), []);

  usePendingNotificationSheet({
    enabled: loadState === 'ready' && !isMockProfile,
    repairs,
    estimates,
    onOpenMaintenance: openMaintenanceFromNotification,
    onOpenEstimate: openEstimateFromNotification,
    fetchMaintenance: fetchMaintenanceForNotification,
    fetchEstimate: fetchEstimateForNotification,
  });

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

  const handleMutationError = (error: unknown, fallback: string) => {
    if (isAccessRevokedError(error)) {
      clearScopedCache(ACCESS_REVOKED_MESSAGE);
      void reload();
      return;
    }
    setLoadError(messageForMechanicAccessError(error, fallback));
  };

  const onChangeStatus = async (item: Maintenance, next: MaintenanceStatus) => {
    if (mutating) return;
    setMutating(true);
    const previous = repairs;
    setRepairs((list) => list.map((row) => (row.id === item.id ? { ...row, status: next } : row)));
    try {
      const updated = await updateMaintenance(item.id, { status: next });
      setRepairs((list) =>
        list.map((row) =>
          row.id === item.id ? { ...updated, status: normalizeStatus(updated.status) } : row
        )
      );
      if (selectedRepair?.id === item.id) {
        setSelectedRepair({ ...updated, status: normalizeStatus(updated.status) });
      }
    } catch (error) {
      setRepairs(previous);
      handleMutationError(error, 'Não foi possível atualizar o estado do reparo.');
    } finally {
      setMutating(false);
    }
  };

  const onCreateRepair = async (vehicleId: string, body: CreateMaintenanceInput) => {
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
      setRepairs((list) => list.map((row) => (row.id === normalized.id ? normalized : row)));
      setSelectedRepair(normalized);
      setSheet('detail');
    } catch (error) {
      handleMutationError(error, 'Não foi possível atualizar o reparo.');
      throw error instanceof Error ? error : new Error('Não foi possível atualizar o reparo.');
    } finally {
      setMutating(false);
    }
  };

  const onCreateEstimate = async (vehicleId: string, body: CreateRepairEstimateInput) => {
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
      setEstimates((list) => list.map((row) => (row.id === updated.id ? updated : row)));
      setSelectedEstimate(updated);
    } catch (error) {
      handleMutationError(error, 'Não foi possível atualizar o orçamento.');
    } finally {
      setMutating(false);
    }
  };

  const openNewRepair = () => {
    if (grantedVehicles.length === 0) return;
    setSheet('repair');
  };

  const openVehicle = (vehicle: LinkedVehicleRef) => {
    router.push({
      pathname: '/vehicles/[vehicleId]',
      params: { vehicleId: vehicle.id },
    });
  };

  return (
    <Screen scroll testID="mechanic-dashboard-screen">
      <View style={{ gap: theme.spacing[20], paddingVertical: theme.spacing[16] }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: theme.spacing[12],
          }}
        >
          <View style={{ flex: 1, gap: theme.spacing[8] }}>
            <Text variant="caption" color="brand" weight="semibold">
              Conta de mecânico
            </Text>
            <Text variant="title">Olá{profile?.name ? `, ${profile.name}` : ''}</Text>
            <Text variant="body" color="secondary">
              Veja clientes vinculados, solicitações pendentes e atenda reparos nos veículos
              liberados.
            </Text>
          </View>
          <NotificationBellButton />
        </View>

        {isMockProfile ? (
          <MechanicLinksListState
            kind="error"
            message="Mock API ativo — a oficina precisa da API real. Desligue EXPO_PUBLIC_API_MOCK e sincronize o perfil."
            onRetry={() => void refreshProfile()}
          />
        ) : (
          <>
            <RedeemInviteForm
              submitting={redeeming}
              error={redeemError}
              onSubmit={(code) => void onRedeem(code)}
            />

            {accessNotice ? (
              <Card>
                <View style={{ gap: theme.spacing[12] }}>
                  <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
                    {accessNotice}
                  </Text>
                  <Button
                    label="Entendi"
                    variant="secondary"
                    onPress={() => setAccessNotice(null)}
                  />
                </View>
              </Card>
            ) : null}

            {loadState === 'loading' && repairs.length === 0 && links.length === 0 ? (
              <Loading label="Carregando oficina…" />
            ) : null}

            {loadState === 'error' && loadError ? (
              <MechanicLinksListState
                kind="error"
                message={loadError}
                onRetry={() => void reload()}
              />
            ) : null}

            {loadState === 'ready' || links.length > 0 ? (
              <>
                <View style={{ gap: theme.spacing[12] }}>
                  <Text variant="subtitle">Solicitações pendentes</Text>
                  {pendingLinks.length === 0 ? (
                    <Card>
                      <Text variant="body" color="secondary">
                        Nenhuma solicitação aguardando aprovação do proprietário.
                      </Text>
                    </Card>
                  ) : (
                    pendingLinks.map((link) => (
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
                  )}
                </View>

                <View style={{ gap: theme.spacing[12] }}>
                  <Text variant="subtitle">Clientes e veículos</Text>
                  {clientGroups.length === 0 ? (
                    <MechanicLinksListState
                      kind="empty"
                      title="Nenhum cliente ativo"
                      message="Quando um proprietário aprovar seu vínculo e liberar veículos, eles aparecem aqui."
                    />
                  ) : (
                    clientGroups.map((group) => (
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
                              <View
                                key={vehicle.id}
                                style={{
                                  gap: theme.spacing[8],
                                  paddingTop: theme.spacing[4],
                                }}
                              >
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
                                  label="Abrir veículo"
                                  variant="secondary"
                                  onPress={() =>
                                    openVehicle({
                                      ...vehicle,
                                      linkId: group.linkId,
                                      ownerId: group.ownerId,
                                      ownerName: group.ownerName,
                                    })
                                  }
                                />
                              </View>
                            ))
                          )}

                          <Button
                            label="Ver vínculo"
                            variant="ghost"
                            onPress={() =>
                              router.push({
                                pathname: '/profile/links/[id]',
                                params: { id: group.linkId },
                              })
                            }
                          />
                        </View>
                      </Card>
                    ))
                  )}
                </View>

                {grantedVehicles.length > 0 ? (
                  <>
                    <VehiclePicker
                      vehicles={grantedVehicles}
                      selectedVehicleId={selectedVehicleId}
                      onSelect={setSelectedVehicleId}
                    />

                    <SummaryRow counts={counts} />

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: theme.spacing[8],
                      }}
                    >
                      <Text variant="subtitle">Reparos</Text>
                      <Button label="Novo reparo" onPress={openNewRepair} />
                    </View>

                    <View style={{ flexDirection: 'row', gap: theme.spacing[8] }}>
                      {KANBAN_COLUMNS.map((column) => {
                        const selected = activeColumn === column.status;
                        return (
                          <Pressable
                            key={column.status}
                            onPress={() => setActiveColumn(column.status)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            accessibilityLabel={`${column.label}, ${counts[column.status]} itens`}
                            style={{
                              flex: 1,
                              paddingVertical: theme.spacing[8],
                              borderBottomWidth: 2,
                              borderBottomColor: selected
                                ? theme.colors.brand.primary
                                : theme.colors.border.default,
                              alignItems: 'center',
                              gap: theme.spacing[4],
                            }}
                          >
                            <Text variant="label" color={selected ? 'brand' : 'secondary'}>
                              {column.label}
                            </Text>
                            <Badge label={String(counts[column.status])} tone="neutral" />
                          </Pressable>
                        );
                      })}
                    </View>

                    {columnItems.length === 0 ? (
                      <Card>
                        <Text variant="body" color="secondary">
                          Nenhum reparo em “{statusLabel(activeColumn)}”.
                          {activeColumn === 'TODO'
                            ? ' Use “Novo reparo” para registrar um atendimento.'
                            : ''}
                        </Text>
                      </Card>
                    ) : (
                      <View style={{ gap: theme.spacing[12] }}>
                        {columnItems.map((item) => (
                          <RepairCard
                            key={item.id}
                            item={item}
                            vehicle={vehicleMap.get(item.vehicleId)}
                            showVehicle={!selectedVehicleId}
                            busy={mutating}
                            updatedByLabel={resolveActorLabel(item.updatedById, actors)}
                            mechanicUpdated={wasUpdatedByMechanic(item.updatedById, actors)}
                            onOpen={(repair) => {
                              setSelectedRepair(repair);
                              setSheet('detail');
                            }}
                            onChangeStatus={(repair, next) => void onChangeStatus(repair, next)}
                          />
                        ))}
                      </View>
                    )}

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: theme.spacing[8],
                      }}
                    >
                      <Text variant="subtitle">Orçamentos</Text>
                      <Button label="Novo orçamento" onPress={() => setSheet('estimate')} />
                    </View>

                    {filteredEstimates.length === 0 ? (
                      <Card>
                        <Text variant="body" color="secondary">
                          Nenhum orçamento nos veículos liberados.
                        </Text>
                      </Card>
                    ) : (
                      <View style={{ gap: theme.spacing[12] }}>
                        {filteredEstimates.map((item) => (
                          <EstimateCard
                            key={item.id}
                            item={item}
                            vehicle={vehicleMap.get(item.vehicleId)}
                            showVehicle={!selectedVehicleId}
                            busy={mutating}
                            onOpen={(estimate) => {
                              setSelectedEstimate(estimate);
                              setSheet('estimate-detail');
                            }}
                          />
                        ))}
                      </View>
                    )}
                  </>
                ) : null}
              </>
            ) : null}
          </>
        )}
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
            {sheet === 'repair' ? (
              <CreateRepairForm
                vehicles={grantedVehicles}
                preferredVehicleId={selectedVehicleId}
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
                vehicle={vehicleMap.get(selectedRepair.vehicleId)}
                createdByLabel={resolveActorLabel(selectedRepair.createdById, actors)}
                updatedByLabel={resolveActorLabel(selectedRepair.updatedById, actors)}
                onEdit={() => setSheet('edit')}
                onClose={() => setSheet('none')}
              />
            ) : null}

            {sheet === 'estimate' ? (
              <CreateEstimateForm
                vehicles={grantedVehicles}
                preferredVehicleId={selectedVehicleId}
                submitting={mutating}
                onSubmit={onCreateEstimate}
                onCancel={() => setSheet('none')}
              />
            ) : null}

            {sheet === 'estimate-detail' && selectedEstimate ? (
              <EstimateDetail
                estimate={selectedEstimate}
                vehicle={vehicleMap.get(selectedEstimate.vehicleId)}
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
