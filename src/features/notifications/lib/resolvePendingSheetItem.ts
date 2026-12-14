import type { Maintenance, RepairEstimate } from '@/services/api';

import type { SheetOpenTarget } from './navigateFromNotification';

export type ResolvePendingSheetResult =
  | { status: 'opened'; kind: 'maintenance'; item: Maintenance }
  | { status: 'opened'; kind: 'estimate'; item: RepairEstimate }
  | { status: 'wait' }
  | { status: 'give_up' };

type ResolvePendingSheetItemInput = {
  pending: SheetOpenTarget;
  repairs: Maintenance[];
  estimates?: RepairEstimate[];
  fetchMaintenance?: (id: string) => Promise<Maintenance>;
  fetchEstimate?: (id: string) => Promise<RepairEstimate>;
};

/**
 * Prefer the already-loaded home list; otherwise fetch by id so a vehicle
 * filter or stale list does not drop the notification sheet (ATP-68).
 */
export async function resolvePendingSheetItem(
  input: ResolvePendingSheetItemInput
): Promise<ResolvePendingSheetResult> {
  const { pending, repairs, estimates, fetchMaintenance, fetchEstimate } = input;

  if (pending.type === 'maintenance') {
    const fromList = repairs.find((row) => row.id === pending.id);
    if (fromList) {
      return { status: 'opened', kind: 'maintenance', item: fromList };
    }
    if (!fetchMaintenance) return { status: 'wait' };
    try {
      const item = await fetchMaintenance(pending.id);
      return { status: 'opened', kind: 'maintenance', item };
    } catch {
      return { status: 'give_up' };
    }
  }

  const fromList = estimates?.find((row) => row.id === pending.id);
  if (fromList) {
    return { status: 'opened', kind: 'estimate', item: fromList };
  }
  if (!fetchEstimate) return { status: 'wait' };
  try {
    const item = await fetchEstimate(pending.id);
    return { status: 'opened', kind: 'estimate', item };
  } catch {
    return { status: 'give_up' };
  }
}
