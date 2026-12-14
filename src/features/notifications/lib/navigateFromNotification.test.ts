import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  gateNotificationOpen,
  hrefForNotification,
  hrefForNotificationResource,
  planForNotificationResource,
} from './navigateFromNotification';
import { parseNotificationData } from './parseNotificationData';

describe('hrefForNotificationResource (ATP-68 role routes)', () => {
  it('routes mechanic links inside the owner group', () => {
    assert.deepEqual(
      hrefForNotificationResource({ type: 'mechanic_link', id: 'link-1' }, { role: 'owner' }),
      {
        pathname: '/(tabs)/profile/links/[id]',
        params: { id: 'link-1' },
      }
    );
  });

  it('routes mechanic links inside the mechanic group', () => {
    assert.deepEqual(
      hrefForNotificationResource({ type: 'mechanic_link', id: 'link-1' }, { role: 'mechanic' }),
      {
        pathname: '/(mechanic)/profile/links/[id]',
        params: { id: 'link-1' },
      }
    );
  });

  it('routes vehicles to the role-scoped vehicle detail screen', () => {
    assert.deepEqual(
      hrefForNotificationResource({ type: 'vehicle', id: 'veh-1' }, { role: 'owner' }),
      {
        pathname: '/(tabs)/vehicles/[vehicleId]',
        params: { vehicleId: 'veh-1' },
      }
    );
    assert.deepEqual(
      hrefForNotificationResource({ type: 'vehicle', id: 'veh-1' }, { role: 'mechanic' }),
      {
        pathname: '/(mechanic)/vehicles/[vehicleId]',
        params: { vehicleId: 'veh-1' },
      }
    );
  });

  it('opens maintenance on home with a sheet target', () => {
    assert.deepEqual(
      planForNotificationResource({ type: 'maintenance', id: 'm-1' }, { role: 'owner' }),
      {
        href: '/(tabs)',
        sheet: { type: 'maintenance', id: 'm-1' },
      }
    );
  });

  it('sends owner estimate notifications to the inbox (no estimate sheet)', () => {
    assert.deepEqual(
      planForNotificationResource({ type: 'estimate', id: 'e-1' }, { role: 'owner' }),
      {
        href: '/(tabs)/profile/notifications',
        sheet: null,
      }
    );
  });

  it('opens mechanic estimate on home with a sheet target', () => {
    assert.deepEqual(
      planForNotificationResource({ type: 'estimate', id: 'e-1' }, { role: 'mechanic' }),
      {
        href: '/(mechanic)',
        sheet: { type: 'estimate', id: 'e-1' },
      }
    );
  });

  it('falls back to the role-scoped inbox when resource is missing', () => {
    assert.equal(
      hrefForNotificationResource(null, { role: 'owner' }),
      '/(tabs)/profile/notifications'
    );
    assert.equal(
      hrefForNotificationResource(null, { role: 'mechanic' }),
      '/(mechanic)/profile/notifications'
    );
  });
});

describe('hrefForNotification', () => {
  it('uses the notification resource and role', () => {
    assert.deepEqual(
      hrefForNotification(
        {
          id: 'n1',
          type: 'MECHANIC_LINK_REQUESTED',
          title: 'Pedido',
          body: '…',
          resource: { type: 'mechanic_link', id: 'link-9' },
          createdAt: '2026-12-11T00:00:00.000Z',
          readAt: null,
        },
        { role: 'owner' }
      ),
      { pathname: '/(tabs)/profile/links/[id]', params: { id: 'link-9' } }
    );
  });
});

describe('gateNotificationOpen', () => {
  it('allows matching role and account', () => {
    const parsed = parseNotificationData({
      resourceType: 'mechanic_link',
      resourceId: 'l1',
      intendedRole: 'owner',
      userId: 'user-1',
    });
    const gate = gateNotificationOpen(parsed, { role: 'owner', profileUserId: 'user-1' });
    assert.equal(gate.ok, true);
  });

  it('blocks intendedRole mismatch without leaking the resource route', () => {
    const parsed = parseNotificationData({
      resourceType: 'vehicle',
      resourceId: 'v1',
      intendedRole: 'mechanic',
    });
    const gate = gateNotificationOpen(parsed, { role: 'owner', profileUserId: 'user-1' });
    assert.equal(gate.ok, false);
    if (!gate.ok) {
      assert.equal(gate.reason, 'role_mismatch');
      assert.equal(gate.fallback.href, '/(tabs)/profile/notifications');
      assert.equal(gate.fallback.sheet, null);
    }
  });

  it('blocks accountUserId mismatch', () => {
    const parsed = parseNotificationData({
      resourceType: 'maintenance',
      resourceId: 'm1',
      accountUserId: 'other-user',
    });
    const gate = gateNotificationOpen(parsed, { role: 'owner', profileUserId: 'user-1' });
    assert.equal(gate.ok, false);
    if (!gate.ok) {
      assert.equal(gate.reason, 'account_mismatch');
    }
  });
});
