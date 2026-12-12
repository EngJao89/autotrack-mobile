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

  it('clear resets badge, token and permission', () => {
    const store = useNotificationsStore.getState();
    store.setUnreadCount(7);
    store.setExpoPushToken('ExponentPushToken[abc]');
    store.setPushPermission('granted');

    store.clear();

    const state = useNotificationsStore.getState();
    assert.equal(state.unreadCount, 0);
    assert.equal(state.expoPushToken, null);
    assert.equal(state.pushPermission, 'unknown');
  });
});
