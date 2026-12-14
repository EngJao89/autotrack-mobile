import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Maintenance, RepairEstimate } from '@/services/api';

import { resolvePendingSheetItem } from './resolvePendingSheetItem';

const repair = (id: string, vehicleId = 'veh-1'): Maintenance =>
  ({
    id,
    vehicleId,
    title: `Repair ${id}`,
    status: 'TODO',
  }) as Maintenance;

const estimate = (id: string, vehicleId = 'veh-1'): RepairEstimate =>
  ({
    id,
    vehicleId,
    title: `Estimate ${id}`,
    status: 'DRAFT',
  }) as RepairEstimate;

describe('resolvePendingSheetItem (ATP-68)', () => {
  it('opens a maintenance from the loaded list without fetching', async () => {
    const item = repair('m-1');
    const result = await resolvePendingSheetItem({
      pending: { type: 'maintenance', id: 'm-1' },
      repairs: [item],
      fetchMaintenance: async () => {
        throw new Error('should not fetch');
      },
    });

    assert.deepEqual(result, { status: 'opened', kind: 'maintenance', item });
  });

  it('fetches maintenance when missing from the list (e.g. vehicle filter)', async () => {
    const fetched = repair('m-2', 'veh-other');
    const result = await resolvePendingSheetItem({
      pending: { type: 'maintenance', id: 'm-2' },
      repairs: [repair('m-1')],
      fetchMaintenance: async (id) => {
        assert.equal(id, 'm-2');
        return fetched;
      },
    });

    assert.deepEqual(result, { status: 'opened', kind: 'maintenance', item: fetched });
  });

  it('waits when maintenance is missing and no fetcher is provided', async () => {
    const result = await resolvePendingSheetItem({
      pending: { type: 'maintenance', id: 'm-missing' },
      repairs: [],
    });

    assert.deepEqual(result, { status: 'wait' });
  });

  it('gives up when maintenance fetch fails', async () => {
    const result = await resolvePendingSheetItem({
      pending: { type: 'maintenance', id: 'm-gone' },
      repairs: [],
      fetchMaintenance: async () => {
        throw new Error('404');
      },
    });

    assert.deepEqual(result, { status: 'give_up' });
  });

  it('opens an estimate from the list or via fetch', async () => {
    const listed = estimate('e-1');
    const fromList = await resolvePendingSheetItem({
      pending: { type: 'estimate', id: 'e-1' },
      repairs: [],
      estimates: [listed],
    });
    assert.deepEqual(fromList, { status: 'opened', kind: 'estimate', item: listed });

    const fetched = estimate('e-2');
    const fromFetch = await resolvePendingSheetItem({
      pending: { type: 'estimate', id: 'e-2' },
      repairs: [],
      estimates: [],
      fetchEstimate: async () => fetched,
    });
    assert.deepEqual(fromFetch, { status: 'opened', kind: 'estimate', item: fetched });
  });
});
