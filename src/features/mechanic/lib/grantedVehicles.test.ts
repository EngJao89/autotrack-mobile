import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MechanicLink } from '@/services/api';

import {
  collectGrantedVehicles,
  findGrantedVehicle,
  linkedVehicleTitle,
  listActiveMechanicClientGroups,
  listPendingMechanicSolicitations,
} from './grantedVehicles';

function link(
  partial: Partial<MechanicLink> & Pick<MechanicLink, 'id' | 'status' | 'myRole'>
): MechanicLink {
  return {
    requestedById: 'mech-1',
    owner: { id: 'owner-1', name: 'Ana' },
    mechanic: { id: 'mech-1', name: 'Bruno' },
    vehicles: [],
    respondedAt: null,
    endedAt: null,
    endedById: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('grantedVehicles (ATP-61)', () => {
  it('groups active mechanic clients and flattens unique vehicles', () => {
    const links = [
      link({
        id: 'l1',
        status: 'ACTIVE',
        myRole: 'MECHANIC',
        owner: { id: 'o1', name: 'Carla' },
        vehicles: [
          { id: 'v1', brand: 'VW', model: 'Gol', year: 2018, licensePlate: 'ABC1D23' },
          { id: 'v2', brand: 'Fiat', model: 'Argo', year: 2020, licensePlate: null },
        ],
      }),
      link({
        id: 'l2',
        status: 'PENDING',
        myRole: 'MECHANIC',
        owner: { id: 'o2', name: 'Diego' },
        vehicles: [],
      }),
      link({
        id: 'l3',
        status: 'ACTIVE',
        myRole: 'OWNER',
        owner: { id: 'self', name: 'Me' },
        vehicles: [{ id: 'v9', brand: 'X', model: 'Y', year: 2021, licensePlate: null }],
      }),
    ];

    const groups = listActiveMechanicClientGroups(links);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]?.ownerName, 'Carla');
    assert.equal(groups[0]?.vehicles.length, 2);

    const granted = collectGrantedVehicles(links);
    assert.deepEqual(
      granted.map((item) => item.id),
      ['v2', 'v1']
    );
    assert.equal(findGrantedVehicle(links, 'v1')?.ownerName, 'Carla');
    assert.equal(findGrantedVehicle(links, 'missing'), null);
  });

  it('lists pending solicitations newest first', () => {
    const links = [
      link({
        id: 'old',
        status: 'PENDING',
        myRole: 'MECHANIC',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
      link({
        id: 'new',
        status: 'PENDING',
        myRole: 'MECHANIC',
        createdAt: '2026-02-01T00:00:00.000Z',
      }),
      link({
        id: 'active',
        status: 'ACTIVE',
        myRole: 'MECHANIC',
      }),
    ];

    const pending = listPendingMechanicSolicitations(links);
    assert.deepEqual(
      pending.map((item) => item.id),
      ['new', 'old']
    );
  });

  it('builds a compact vehicle title', () => {
    assert.equal(linkedVehicleTitle({ brand: 'Honda', model: 'Civic' }), 'Honda Civic');
  });
});
