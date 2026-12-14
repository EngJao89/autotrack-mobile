import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { notificationResponseKey, parseNotificationData } from './parseNotificationData';

describe('parseNotificationData', () => {
  it('parses resource, event and account fields', () => {
    assert.deepEqual(
      parseNotificationData({
        resourceType: 'maintenance',
        resourceId: 'm-9',
        eventType: 'MAINTENANCE_CREATED',
        notificationId: 'n-1',
        intendedRole: 'OWNER',
        userId: 'u-1',
      }),
      {
        resource: { type: 'maintenance', id: 'm-9' },
        eventType: 'MAINTENANCE_CREATED',
        notificationId: 'n-1',
        intendedRole: 'owner',
        accountUserId: 'u-1',
      }
    );
  });

  it('maps USER/MECHANIC role aliases', () => {
    assert.equal(parseNotificationData({ role: 'USER' }).intendedRole, 'owner');
    assert.equal(parseNotificationData({ audienceRole: 'MECHANIC' }).intendedRole, 'mechanic');
  });

  it('returns nulls for empty payloads', () => {
    assert.deepEqual(parseNotificationData(undefined), {
      resource: null,
      eventType: null,
      notificationId: null,
      intendedRole: null,
      accountUserId: null,
    });
  });
});

describe('notificationResponseKey', () => {
  it('prefers notificationId then identifier then date', () => {
    assert.equal(notificationResponseKey({ notificationId: 'n1' }), 'nid:n1');
    assert.equal(notificationResponseKey({ identifier: 'os-1' }), 'id:os-1');
    assert.equal(notificationResponseKey({ date: 42 }), 'date:42');
  });
});
