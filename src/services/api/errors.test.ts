import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiError, isAbortError, messageFromApiBody } from './errors';

describe('ApiError', () => {
  it('extracts code and requestId from API body', () => {
    const error = new ApiError('not found', 404, {
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'not found',
      requestId: 'req-1',
    });

    assert.equal(error.status, 404);
    assert.equal(error.code, 'NOT_FOUND');
    assert.equal(error.requestId, 'req-1');
    assert.equal(error.aborted, false);
    assert.deepEqual(error.fieldErrors, []);
  });

  it('exposes field-level validation errors from the API body (ATP-49)', () => {
    const error = new ApiError('Request validation failed', 400, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      errors: [
        { field: 'phone', messages: ['phone must be a valid E.164 number'] },
        { field: 'name', messages: ['name must be longer than or equal to 2 characters'] },
      ],
      requestId: 'req-2',
    });

    assert.equal(error.code, 'VALIDATION_ERROR');
    assert.deepEqual(error.fieldErrors, [
      { field: 'phone', messages: ['phone must be a valid E.164 number'] },
      { field: 'name', messages: ['name must be longer than or equal to 2 characters'] },
    ]);
  });

  it('ignores malformed field errors', () => {
    const error = new ApiError('bad', 400, {
      errors: [
        null,
        { field: 1, messages: [] },
        { field: 'x' },
        { field: 'ok', messages: ['m', 2] },
      ],
    });

    assert.deepEqual(error.fieldErrors, [{ field: 'ok', messages: ['m'] }]);
  });
});

describe('messageFromApiBody', () => {
  it('prefers message from body', () => {
    assert.equal(messageFromApiBody({ message: 'boom' }, 'fallback'), 'boom');
  });

  it('falls back when message missing', () => {
    assert.equal(messageFromApiBody({ code: 'X' }, 'fallback'), 'fallback');
  });
});

describe('isAbortError', () => {
  it('detects ApiError aborted flag', () => {
    assert.equal(isAbortError(new ApiError('x', 0, null, { aborted: true })), true);
  });

  it('detects axios CanceledError shape', () => {
    assert.equal(isAbortError({ name: 'CanceledError', code: 'ERR_CANCELED' }), true);
  });

  it('returns false for regular errors', () => {
    assert.equal(isAbortError(new Error('network')), false);
  });
});
