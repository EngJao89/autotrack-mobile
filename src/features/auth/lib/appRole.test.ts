import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { appRoleFromProfile, homeHrefForRole } from './appRole';

describe('appRole helpers (ATP-58)', () => {
  it('maps isMechanic to app roles', () => {
    assert.equal(appRoleFromProfile({ isMechanic: false }), 'owner');
    assert.equal(appRoleFromProfile({ isMechanic: true }), 'mechanic');
  });

  it('maps roles to home hrefs', () => {
    assert.equal(homeHrefForRole('owner'), '/(tabs)');
    assert.equal(homeHrefForRole('mechanic'), '/(mechanic)');
  });
});
