import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { hrefForNotification, hrefForNotificationResource } from './navigateFromNotification';

describe('hrefForNotificationResource', () => {
  it('routes mechanic links to the link detail screen', () => {
    assert.deepEqual(hrefForNotificationResource({ type: 'mechanic_link', id: 'link-1' }), {
      pathname: '/profile/links/[id]',
      params: { id: 'link-1' },
    });
  });

  it('routes vehicles to the vehicle detail screen', () => {
    assert.deepEqual(hrefForNotificationResource({ type: 'vehicle', id: 'veh-1' }), {
      pathname: '/vehicles/[vehicleId]',
      params: { vehicleId: 'veh-1' },
    });
  });

  it('falls back to the inbox when resource is missing', () => {
    assert.equal(hrefForNotificationResource(null), '/profile/notifications');
  });
});

describe('hrefForNotification', () => {
  it('uses the notification resource', () => {
    assert.deepEqual(
      hrefForNotification({
        id: 'n1',
        type: 'MECHANIC_LINK_REQUESTED',
        title: 'Pedido',
        body: '…',
        resource: { type: 'mechanic_link', id: 'link-9' },
        createdAt: '2026-12-11T00:00:00.000Z',
        readAt: null,
      }),
      { pathname: '/profile/links/[id]', params: { id: 'link-9' } }
    );
  });
});
