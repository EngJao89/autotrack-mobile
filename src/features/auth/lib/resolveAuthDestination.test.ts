import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveAuthDestination } from './resolveAuthDestination';

describe('resolveAuthDestination (ATP-58)', () => {
  it('waits while Firebase auth is loading', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'loading',
        profileStatus: 'idle',
        pendingRoleSelection: false,
        role: null,
        routeGroup: null,
        authScreen: null,
      }),
      { type: 'wait' }
    );
  });

  it('sends unauthenticated users to login outside the auth group', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'unauthenticated',
        profileStatus: 'idle',
        pendingRoleSelection: false,
        role: null,
        routeGroup: '(tabs)',
        authScreen: null,
      }),
      { type: 'login' }
    );
  });

  it('does not assume a role when profile sync failed', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'authenticated',
        profileStatus: 'error',
        pendingRoleSelection: false,
        role: null,
        routeGroup: '(tabs)',
        authScreen: null,
      }),
      { type: 'profile-error' }
    );
  });

  it('routes first-time signup to choose-role', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'authenticated',
        profileStatus: 'ready',
        pendingRoleSelection: true,
        role: 'owner',
        routeGroup: '(tabs)',
        authScreen: null,
      }),
      { type: 'choose-role' }
    );
  });

  it('blocks owner deep links into mechanic tabs', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'authenticated',
        profileStatus: 'ready',
        pendingRoleSelection: false,
        role: 'owner',
        routeGroup: '(mechanic)',
        authScreen: null,
      }),
      { type: 'owner-home' }
    );
  });

  it('blocks mechanic deep links into owner tabs', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'authenticated',
        profileStatus: 'ready',
        pendingRoleSelection: false,
        role: 'mechanic',
        routeGroup: '(tabs)',
        authScreen: null,
      }),
      { type: 'mechanic-home' }
    );
  });

  it('sends authenticated users leaving auth screens to the role home', () => {
    assert.deepEqual(
      resolveAuthDestination({
        authStatus: 'authenticated',
        profileStatus: 'ready',
        pendingRoleSelection: false,
        role: 'mechanic',
        routeGroup: '(auth)',
        authScreen: 'login',
      }),
      { type: 'mechanic-home' }
    );
  });
});
