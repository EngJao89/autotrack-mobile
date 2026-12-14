import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { useNotificationsStore } from './notificationsStore';

describe('notificationsStore', () => {
  beforeEach(() => {
    useNotificationsStore.getState().clear();
  });

  it('setUnreadCount never goes below zero', () => {
    useNotificationsStore.getState().setUnreadCount(-3);
    assert.equal(useNotificationsStore.getState().unreadCount, 0);

    useNotificationsStore.getState().setUnreadCount(4);
    assert.equal(useNotificationsStore.getState().unreadCount, 4);
  });

  it('clear resets badge, token, permission and pending open', () => {
    const store = useNotificationsStore.getState();
    store.setUnreadCount(7);
    store.setExpoPushToken('ExponentPushToken[abc]');
    store.setPushPermission('granted');
    store.queueNotificationOpen({
      responseKey: 'nid:1',
      resource: { type: 'vehicle', id: 'v1' },
      eventType: null,
      notificationId: '1',
      intendedRole: null,
      accountUserId: null,
    });

    store.clear();

    const state = useNotificationsStore.getState();
    assert.equal(state.unreadCount, 0);
    assert.equal(state.expoPushToken, null);
    assert.equal(state.pushPermission, 'unknown');
    assert.equal(state.pendingNotificationOpen, null);
  });

  it('clearSessionCues can keep a cold-start pending open', () => {
    useNotificationsStore.getState().queueNotificationOpen({
      responseKey: 'nid:cold',
      resource: { type: 'mechanic_link', id: 'l1' },
      eventType: 'MECHANIC_LINK_REQUESTED',
      notificationId: null,
      intendedRole: 'owner',
      accountUserId: null,
    });
    useNotificationsStore.getState().setUnreadCount(3);

    useNotificationsStore.getState().clearSessionCues({ dropPendingOpen: false });

    const state = useNotificationsStore.getState();
    assert.equal(state.unreadCount, 0);
    assert.equal(state.pendingNotificationOpen?.responseKey, 'nid:cold');
  });

  it('ignores queue when response was already handled', () => {
    useNotificationsStore.getState().markResponseHandled('nid:1');
    useNotificationsStore.getState().queueNotificationOpen({
      responseKey: 'nid:1',
      resource: null,
      eventType: null,
      notificationId: '1',
      intendedRole: null,
      accountUserId: null,
    });
    assert.equal(useNotificationsStore.getState().pendingNotificationOpen, null);
  });

  it('consumePendingSheetOpen returns and clears the sheet target', () => {
    useNotificationsStore.getState().setPendingSheetOpen({ type: 'maintenance', id: 'm1' });
    assert.deepEqual(useNotificationsStore.getState().consumePendingSheetOpen(), {
      type: 'maintenance',
      id: 'm1',
    });
    assert.equal(useNotificationsStore.getState().pendingSheetOpen, null);
  });
});
