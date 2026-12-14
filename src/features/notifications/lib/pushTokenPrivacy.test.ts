import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { maskPushToken, samePushToken } from './pushTokenPrivacy';

describe('pushTokenPrivacy', () => {
  it('masks Expo push tokens without exposing the full value', () => {
    const token = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';
    const masked = maskPushToken(token);
    assert.equal(masked.includes('xxxxxxxxxxxxxxxxxxxxxx'), false);
    assert.match(masked, /ExponentPushToken/);
    assert.match(masked, /…/);
  });

  it('compares tokens by trimmed equality', () => {
    assert.equal(samePushToken('a', 'a'), true);
    assert.equal(samePushToken(' a ', 'a'), true);
    assert.equal(samePushToken('a', 'b'), false);
    assert.equal(samePushToken(null, 'a'), false);
  });
});
