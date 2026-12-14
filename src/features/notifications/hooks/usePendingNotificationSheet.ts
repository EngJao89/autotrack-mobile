import { useEffect } from 'react';

import type { Maintenance, RepairEstimate } from '@/services/api';

import { useNotificationsStore } from '../store/notificationsStore';

type UsePendingNotificationSheetInput = {
  enabled: boolean;
  repairs: Maintenance[];
  estimates?: RepairEstimate[];
  onOpenMaintenance: (item: Maintenance) => void;
  onOpenEstimate?: (item: RepairEstimate) => void;
};

/**
 * Consumes `pendingSheetOpen` after home data is ready (push / inbox deep link).
 */
export function usePendingNotificationSheet({
  enabled,
  repairs,
  estimates,
  onOpenMaintenance,
  onOpenEstimate,
}: UsePendingNotificationSheetInput) {
  const pendingSheetOpen = useNotificationsStore((s) => s.pendingSheetOpen);
  const consumePendingSheetOpen = useNotificationsStore((s) => s.consumePendingSheetOpen);

  useEffect(() => {
    if (!enabled || !pendingSheetOpen) return;

    if (pendingSheetOpen.type === 'maintenance') {
      const item = repairs.find((row) => row.id === pendingSheetOpen.id);
      consumePendingSheetOpen();
      if (item) onOpenMaintenance(item);
      return;
    }

    if (pendingSheetOpen.type === 'estimate') {
      const item = estimates?.find((row) => row.id === pendingSheetOpen.id);
      consumePendingSheetOpen();
      if (item) onOpenEstimate?.(item);
    }
  }, [
    enabled,
    repairs,
    estimates,
    onOpenMaintenance,
    onOpenEstimate,
    pendingSheetOpen,
    consumePendingSheetOpen,
  ]);
}
