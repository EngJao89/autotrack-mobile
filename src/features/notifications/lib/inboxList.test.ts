import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { AppNotification } from '@/services/api';

import {
  decrementUnreadCount,
  markAllNotificationsLocally,
  replaceNotificationItem,
} from './inboxList';

function notification(
  partial: Partial<AppNotification> & Pick<AppNotification, 'id'>
): AppNotification {
  return {
    type: 'MAINTENANCE_CREATED',
    title: 'Título',
    body: 'Corpo',
    resource: null,
    createdAt: '2026-03-01T12:00:00.000Z',
    readAt: null,
    ...partial,
  };
}

describe('inboxList', () => {
  it('replaceNotificationItem updates only the matching id', () => {
    const list = [notification({ id: 'a', title: 'A' }), notification({ id: 'b', title: 'B' })];
    const updated = notification({
      id: 'a',
      title: 'A lida',
      readAt: '2026-03-01T13:00:00.000Z',
    });

    const next = replaceNotificationItem(list, updated);
    assert.equal(next[0]?.readAt, '2026-03-01T13:00:00.000Z');
    assert.equal(next[0]?.title, 'A lida');
    assert.equal(next[1]?.title, 'B');
    assert.equal(next[1]?.readAt, null);
  });

  it('markAllNotificationsLocally stamps only unread rows', () => {
    const readAt = '2026-03-01T14:00:00.000Z';
    const list = [
      notification({ id: 'a' }),
      notification({ id: 'b', readAt: '2026-03-01T10:00:00.000Z' }),
    ];

    const next = markAllNotificationsLocally(list, readAt);
    assert.equal(next[0]?.readAt, readAt);
    assert.equal(next[1]?.readAt, '2026-03-01T10:00:00.000Z');
  });

  it('decrementUnreadCount floors at zero', () => {
    assert.equal(decrementUnreadCount(2), 1);
    assert.equal(decrementUnreadCount(0), 0);
  });
});
