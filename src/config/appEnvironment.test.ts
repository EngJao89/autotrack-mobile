import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isLocalApiHost,
  normalizeAppEnvironment,
  resolveAppEnvironment,
  rewriteLocalhostForAndroidEmulator,
  validateApiUrl,
} from './appEnvironment';

describe('normalizeAppEnvironment / resolveAppEnvironment (ATP-70)', () => {
  it('maps production aliases', () => {
    assert.equal(normalizeAppEnvironment('production'), 'production');
    assert.equal(normalizeAppEnvironment('PROD'), 'production');
  });

  it('defaults unknown and empty values to development', () => {
    assert.equal(normalizeAppEnvironment(''), 'development');
    assert.equal(normalizeAppEnvironment('staging'), 'development');
    assert.equal(normalizeAppEnvironment(undefined), 'development');
  });

  it('prefers APP_VARIANT over EXPO_PUBLIC_APP_ENV', () => {
    assert.equal(
      resolveAppEnvironment({ appVariant: 'production', appEnv: 'development' }),
      'production'
    );
  });
});

describe('validateApiUrl (ATP-70)', () => {
  it('requires a URL', () => {
    const result = validateApiUrl('', 'development');
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, 'MISSING');
  });

  it('accepts localhost HTTP in development', () => {
    const result = validateApiUrl('http://localhost:3333', 'development');
    assert.deepEqual(result, { ok: true, url: 'http://localhost:3333' });
  });

  it('rejects localhost and HTTP in production', () => {
    const local = validateApiUrl('http://localhost:3333', 'production');
    assert.equal(local.ok, false);
    if (!local.ok) assert.equal(local.code, 'INSECURE_IN_PRODUCTION');

    const loopbackHttps = validateApiUrl('https://127.0.0.1:3333', 'production');
    assert.equal(loopbackHttps.ok, false);
    if (!loopbackHttps.ok) assert.equal(loopbackHttps.code, 'LOCALHOST_IN_PRODUCTION');
  });

  it('accepts the Render production URL', () => {
    const result = validateApiUrl('https://autotrack-api-5r68.onrender.com', 'production');
    assert.equal(result.ok, true);
  });
});

describe('rewriteLocalhostForAndroidEmulator (ATP-70)', () => {
  it('rewrites localhost on Android', () => {
    assert.equal(
      rewriteLocalhostForAndroidEmulator('http://localhost:3333', 'android'),
      'http://10.0.2.2:3333'
    );
  });

  it('keeps localhost on iOS and production hosts on Android', () => {
    assert.equal(
      rewriteLocalhostForAndroidEmulator('http://localhost:3333', 'ios'),
      'http://localhost:3333'
    );
    assert.equal(
      rewriteLocalhostForAndroidEmulator('https://autotrack-api-5r68.onrender.com', 'android'),
      'https://autotrack-api-5r68.onrender.com'
    );
  });
});

describe('isLocalApiHost', () => {
  it('detects loopback and common LAN hosts', () => {
    assert.equal(isLocalApiHost('localhost'), true);
    assert.equal(isLocalApiHost('10.0.2.2'), true);
    assert.equal(isLocalApiHost('192.168.0.10'), true);
    assert.equal(isLocalApiHost('autotrack-api-5r68.onrender.com'), false);
  });
});
