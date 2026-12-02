import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatInviteCodeDisplay, isValidInviteCodeInput, normalizeInviteCode } from './inviteCode';

describe('inviteCode', () => {
  it('normalizes separators and case', () => {
    assert.equal(normalizeInviteCode('abcde-fghjk'), 'ABCDEFGHJK');
    assert.equal(normalizeInviteCode(' ab cde fghjk '), 'ABCDEFGHJK');
  });

  it('formats 10-char codes with a hyphen', () => {
    assert.equal(formatInviteCodeDisplay('abcdefghjk'), 'ABCDE-FGHJK');
  });

  it('validates length after normalize', () => {
    assert.equal(isValidInviteCodeInput('ABCD-EFGH'), true);
    assert.equal(isValidInviteCodeInput('short'), false);
  });
});
