import { useEffect } from 'react';

import type { Maintenance, RepairEstimate } from '@/services/api';

import { resolvePendingSheetItem } from '../lib/resolvePendingSheetItem';
import { useNotificationsStore } from '../store/notificationsStore';

type UsePendingNotificationSheetInput = {
  enabled: boolean;
  repairs: Maintenance[];
  estimates?: RepairEstimate[];
  onOpenMaintenance: (item: Maintenance) => void;
  onOpenEstimate?: (item: RepairEstimate) => void;
  /** Used when the repair is missing from the loaded (possibly filtered) list. */
  fetchMaintenance?: (id: string) => Promise<Maintenance>;
  /** Used when the estimate is missing from the loaded (possibly filtered) list. */
  fetchEstimate?: (id: string) => Promise<RepairEstimate>;
};

/**
 * Consumes `pendingSheetOpen` after home data is ready (push / inbox deep link).
 * Keeps the target until the item is found or a fetch settles, so filters do not drop it.
 */
export function usePendingNotificationSheet({
  enabled,
  repairs,
  estimates,
  onOpenMaintenance,
  onOpenEstimate,
  fetchMaintenance,
  fetchEstimate,
}: UsePendingNotificationSheetInput) {
  const pendingSheetOpen = useNotificationsStore((s) => s.pendingSheetOpen);
  const consumePendingSheetOpen = useNotificationsStore((s) => s.consumePendingSheetOpen);

  useEffect(() => {
    if (!enabled || !pendingSheetOpen) return;

    let cancelled = false;

    void (async () => {
      const result = await resolvePendingSheetItem({
        pending: pendingSheetOpen,
        repairs,
        estimates,
        fetchMaintenance,
        fetchEstimate,
      });

      if (cancelled || result.status === 'wait') return;

      consumePendingSheetOpen();

      if (result.status === 'give_up') return;

      if (result.kind === 'maintenance') {
        onOpenMaintenance(result.item);
        return;
      }

      onOpenEstimate?.(result.item);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    repairs,
    estimates,
    onOpenMaintenance,
    onOpenEstimate,
    fetchMaintenance,
    fetchEstimate,
    pendingSheetOpen,
    consumePendingSheetOpen,
  ]);
}
