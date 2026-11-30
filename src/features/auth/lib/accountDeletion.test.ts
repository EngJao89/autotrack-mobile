import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  AccountDeletionError,
  DELETE_CONFIRMATION_WORD,
  isDeleteConfirmationValid,
  isRecentSignIn,
  isRequiresRecentLoginError,
  RECENT_SIGN_IN_WINDOW_MS,
  resolveSignInMethod,
} from './accountDeletion';

describe('isRecentSignIn', () => {
  const now = 1_700_000_000_000;

  it('accepts a sign-in inside the window', () => {
    assert.equal(isRecentSignIn(now - 60_000, now), true);
    assert.equal(isRecentSignIn(now - RECENT_SIGN_IN_WINDOW_MS, now), true);
  });

  it('rejects a sign-in older than the window', () => {
    assert.equal(isRecentSignIn(now - RECENT_SIGN_IN_WINDOW_MS - 1, now), false);
  });

  it('rejects a missing, invalid or future auth time', () => {
    assert.equal(isRecentSignIn(null, now), false);
    assert.equal(isRecentSignIn(Number.NaN, now), false);
    assert.equal(isRecentSignIn(now + 5_000, now), false);
  });
});

describe('resolveSignInMethod', () => {
  it('prefers password when linked', () => {
    assert.equal(resolveSignInMethod(['google.com', 'password']), 'password');
  });

  it('detects Google-only accounts', () => {
    assert.equal(resolveSignInMethod(['google.com']), 'google');
  });

  it('is unknown for other providers', () => {
    assert.equal(resolveSignInMethod(['apple.com']), 'unknown');
    assert.equal(resolveSignInMethod([]), 'unknown');
  });
});

describe('isRequiresRecentLoginError', () => {
  it('matches the Firebase code only', () => {
    assert.equal(isRequiresRecentLoginError({ code: 'auth/requires-recent-login' }), true);
    assert.equal(isRequiresRecentLoginError({ code: 'auth/network-request-failed' }), false);
    assert.equal(isRequiresRecentLoginError(new Error('x')), false);
    assert.equal(isRequiresRecentLoginError(null), false);
  });
});

describe('isDeleteConfirmationValid', () => {
  it('requires the confirmation word, ignoring case and spaces', () => {
    assert.equal(isDeleteConfirmationValid(DELETE_CONFIRMATION_WORD), true);
    assert.equal(isDeleteConfirmationValid('  excluir '), true);
    assert.equal(isDeleteConfirmationValid('excluir conta'), false);
    assert.equal(isDeleteConfirmationValid(''), false);
  });
});

describe('AccountDeletionError', () => {
  it('defaults to API data not deleted', () => {
    const error = new AccountDeletionError('API_FAILED', 'falhou');
    assert.equal(error.apiDeleted, false);
    assert.equal(error.code, 'API_FAILED');
    assert.ok(error instanceof Error);
  });

  it('flags a partial failure when the API data is already gone', () => {
    const error = new AccountDeletionError('FIREBASE_FAILED', 'falhou', true);
    assert.equal(error.apiDeleted, true);
  });
});
