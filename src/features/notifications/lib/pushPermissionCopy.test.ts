import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { pushPermissionStatusLabel, shouldOfferOpenSettings } from './pushPermissionCopy';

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
});
