import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PUSH_PERMISSION_BENEFIT_COPY,
  mapPushRegistrationFailureToPermission,
  pushPermissionStatusLabel,
  shouldOfferOpenSettings,
} from './pushPermissionCopy';

describe('pushPermissionCopy', () => {
  it('offers system settings only when permission is denied', () => {
    assert.equal(shouldOfferOpenSettings('denied'), true);
    assert.equal(shouldOfferOpenSettings('granted'), false);
    assert.equal(shouldOfferOpenSettings('unknown'), false);
    assert.equal(shouldOfferOpenSettings('unavailable'), false);
  });

  it('returns Portuguese status labels', () => {
    assert.match(pushPermissionStatusLabel('denied'), /desativada/i);
    assert.match(pushPermissionStatusLabel('granted'), /concedida/i);
    assert.match(pushPermissionStatusLabel('unavailable'), /indisponível/i);
    assert.match(pushPermissionStatusLabel('unknown'), /não verificada/i);
  });

  it('maps registration failures to store permission states', () => {
    assert.equal(mapPushRegistrationFailureToPermission('permission_denied'), 'denied');
    assert.equal(mapPushRegistrationFailureToPermission('permission_blocked'), 'denied');
    assert.equal(mapPushRegistrationFailureToPermission('expo_go'), 'unavailable');
    assert.equal(mapPushRegistrationFailureToPermission('not_device'), 'unavailable');
  });

  it('exposes benefit copy before the OS prompt', () => {
    assert.match(PUSH_PERMISSION_BENEFIT_COPY, /alertas/i);
  });
});
