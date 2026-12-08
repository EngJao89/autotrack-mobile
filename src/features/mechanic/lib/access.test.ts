import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiError } from '@/services/api/errors';

import {
  ACCESS_REVOKED_MESSAGE,
  isAccessRevokedError,
  messageForMechanicAccessError,
} from './access';

describe('mechanic access helpers (ATP-61)', () => {
  it('treats 403 as revoked access', () => {
    const error = new ApiError('Forbidden', 403, { code: 'FORBIDDEN' });
    assert.equal(isAccessRevokedError(error), true);
    assert.equal(messageForMechanicAccessError(error, 'x'), ACCESS_REVOKED_MESSAGE);
  });

  it('treats explicit revoke codes as revoked even when status differs', () => {
    const error = new ApiError('Gone', 409, { code: 'LINK_REVOKED' });
    assert.equal(isAccessRevokedError(error), true);
  });

  it('passes through other API errors', () => {
    const error = new ApiError('Boom', 500, { code: 'INTERNAL' });
    assert.equal(isAccessRevokedError(error), false);
    assert.equal(messageForMechanicAccessError(error, 'fallback'), 'Boom');
  });

  it('falls back for unknown errors', () => {
    assert.equal(messageForMechanicAccessError('nope', 'fallback'), 'fallback');
  });
});
