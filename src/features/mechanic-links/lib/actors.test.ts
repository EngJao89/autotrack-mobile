import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MechanicLink } from '@/services/api';

import {
  buildActorDirectory,
  resolveActorKind,
  resolveActorLabel,
  wasUpdatedByMechanic,
} from './actors';

function link(partial: Partial<MechanicLink> & Pick<MechanicLink, 'id'>): MechanicLink {
  return {
    status: 'ACTIVE',
    myRole: 'OWNER',
    owner: { id: 'owner-1', name: 'Ana' },
    mechanic: { id: 'mech-1', name: 'Bruno' },
    requestedById: 'mech-1',
    vehicles: [],
    respondedAt: null,
    endedAt: null,
    endedById: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('actors', () => {
  it('labels self, partner, and unknown', () => {
    const directory = buildActorDirectory('owner-1', [link({ id: 'l1' })]);
    assert.equal(resolveActorLabel('owner-1', directory), 'Você');
    assert.equal(resolveActorLabel('mech-1', directory), 'Bruno');
    assert.equal(resolveActorLabel(null, directory), 'Não informado');
    assert.equal(resolveActorLabel('other', directory), 'Outro usuário');
  });

  it('detects mechanic updates', () => {
    const directory = buildActorDirectory('owner-1', [link({ id: 'l1' })]);
    assert.equal(wasUpdatedByMechanic('mech-1', directory), true);
    assert.equal(wasUpdatedByMechanic('owner-1', directory), false);
    assert.equal(resolveActorKind('mech-1', directory), 'mechanic');
  });
});
