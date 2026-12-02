import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MechanicLink } from '@/services/api';

import {
  formatGrantedVehiclesSummary,
  isOwnerPendingLink,
  mechanicLinkPartnerName,
  mechanicLinkStatusLabel,
  sortMechanicLinks,
} from './status';

function link(partial: Partial<MechanicLink> & Pick<MechanicLink, 'id' | 'status'>): MechanicLink {
  return {
    myRole: 'OWNER',
    owner: { id: 'o', name: 'Owner' },
    mechanic: { id: 'm', name: 'Mech' },
    requestedById: 'm',
    vehicles: [],
    respondedAt: null,
    endedAt: null,
    endedById: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('mechanic link status helpers', () => {
  it('labels and partner names', () => {
    assert.equal(mechanicLinkStatusLabel('PENDING'), 'Pendente');
    assert.equal(
      mechanicLinkPartnerName(link({ id: '1', status: 'PENDING', myRole: 'OWNER' })),
      'Mech'
    );
    assert.equal(isOwnerPendingLink(link({ id: '1', status: 'PENDING', myRole: 'OWNER' })), true);
  });

  it('sorts pending before active before revoked', () => {
    const sorted = sortMechanicLinks([
      link({ id: 'a', status: 'REVOKED', updatedAt: '2026-01-03T00:00:00.000Z' }),
      link({ id: 'b', status: 'PENDING', updatedAt: '2026-01-01T00:00:00.000Z' }),
      link({ id: 'c', status: 'ACTIVE', updatedAt: '2026-01-02T00:00:00.000Z' }),
    ]);
    assert.deepEqual(
      sorted.map((item) => item.id),
      ['b', 'c', 'a']
    );
  });

  it('summarizes granted vehicles', () => {
    assert.equal(
      formatGrantedVehiclesSummary(link({ id: '1', status: 'ACTIVE' })),
      'Nenhum veículo concedido'
    );
    assert.equal(
      formatGrantedVehiclesSummary(
        link({
          id: '1',
          status: 'ACTIVE',
          vehicles: [
            { id: 'v1', brand: 'Toyota', model: 'Corolla', year: 2020, licensePlate: null },
          ],
        })
      ),
      'Toyota Corolla'
    );
  });
});
