import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  AVATAR_MAX_INPUT_BYTES,
  avatarStoragePath,
  describeAvatarSaveStatus,
  isOwnedAvatarPath,
  isStorageCanceledCode,
  mapAvatarStorageError,
  newAvatarNonce,
  uploadPercent,
  validateAvatarAsset,
} from './avatar';

describe('validateAvatarAsset (ATP-52)', () => {
  it('accepts common image types', () => {
    for (const mimeType of ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'IMAGE/JPEG']) {
      assert.deepEqual(validateAvatarAsset({ uri: 'file:///a.jpg', mimeType }), { ok: true });
    }
  });

  it('accepts a missing MIME type (the re-encode validates it)', () => {
    assert.deepEqual(validateAvatarAsset({ uri: 'file:///a.jpg', mimeType: null }), { ok: true });
  });

  it('rejects non-image MIME types', () => {
    const result = validateAvatarAsset({ uri: 'file:///v.mp4', mimeType: 'video/mp4' });
    assert.equal(result.ok, false);
  });

  it('rejects an empty uri', () => {
    const result = validateAvatarAsset({ uri: '' });
    assert.equal(result.ok, false);
  });

  it('rejects files above the input limit and accepts the limit itself', () => {
    const over = validateAvatarAsset({
      uri: 'file:///a.jpg',
      mimeType: 'image/jpeg',
      fileSize: AVATAR_MAX_INPUT_BYTES + 1,
    });
    assert.equal(over.ok, false);

    const atLimit = validateAvatarAsset({
      uri: 'file:///a.jpg',
      mimeType: 'image/jpeg',
      fileSize: AVATAR_MAX_INPUT_BYTES,
    });
    assert.deepEqual(atLimit, { ok: true });
  });
});

describe('avatarStoragePath (ATP-52)', () => {
  it('builds users/{uid}/avatars/{nonce}.jpg', () => {
    assert.equal(
      avatarStoragePath('abc123XYZ', 'm1x2-ab12cd'),
      'users/abc123XYZ/avatars/m1x2-ab12cd.jpg'
    );
  });

  it('rejects uids and nonces that could escape the user folder', () => {
    assert.throws(() => avatarStoragePath('../other', 'n1'));
    assert.throws(() => avatarStoragePath('', 'n1'));
    assert.throws(() => avatarStoragePath('uid', 'a/b'));
    assert.throws(() => avatarStoragePath('uid', ''));
  });
});

describe('isOwnedAvatarPath (ATP-52)', () => {
  it('matches only avatars under the same user', () => {
    assert.equal(isOwnedAvatarPath('users/u1/avatars/n1.jpg', 'u1'), true);
    assert.equal(isOwnedAvatarPath('users/u2/avatars/n1.jpg', 'u1'), false);
    assert.equal(isOwnedAvatarPath('users/u1/avatars/sub/n1.jpg', 'u1'), false);
    assert.equal(isOwnedAvatarPath('users/u1/documents/cnh.pdf', 'u1'), false);
    assert.equal(isOwnedAvatarPath('users/u1/avatars/n1.jpg', 'bad uid'), false);
  });
});

describe('newAvatarNonce (ATP-52)', () => {
  it('produces a value accepted by avatarStoragePath', () => {
    const nonce = newAvatarNonce(1_700_000_000_000, 0.123456);
    assert.doesNotThrow(() => avatarStoragePath('u1', nonce));
  });

  it('differs between uploads at different times', () => {
    assert.notEqual(newAvatarNonce(1, 0.5), newAvatarNonce(2, 0.5));
  });
});

describe('uploadPercent (ATP-52)', () => {
  it('rounds and clamps progress', () => {
    assert.equal(uploadPercent(0, 100), 0);
    assert.equal(uploadPercent(50, 100), 50);
    assert.equal(uploadPercent(1, 3), 33);
    assert.equal(uploadPercent(150, 100), 100);
  });

  it('returns 0 for unknown or empty totals', () => {
    assert.equal(uploadPercent(10, 0), 0);
    assert.equal(uploadPercent(10, Number.NaN), 0);
  });
});

describe('storage errors (ATP-52)', () => {
  it('detects the canceled code only', () => {
    assert.equal(isStorageCanceledCode('storage/canceled'), true);
    assert.equal(isStorageCanceledCode('storage/unauthorized'), false);
    assert.equal(isStorageCanceledCode(undefined), false);
  });

  it('maps known codes to Portuguese messages without raw SDK text', () => {
    assert.match(mapAvatarStorageError('storage/unauthorized'), /permissão/);
    assert.match(mapAvatarStorageError('storage/quota-exceeded'), /espaço/);
    assert.match(mapAvatarStorageError('storage/retry-limit-exceeded'), /conexão/);
    assert.match(mapAvatarStorageError('storage/whatever'), /Não foi possível enviar/);
    assert.match(mapAvatarStorageError(undefined), /Não foi possível enviar/);
  });
});

describe('describeAvatarSaveStatus (ATP-52)', () => {
  it('explains session, permission, missing profile and generic failures', () => {
    assert.match(describeAvatarSaveStatus(401), /sessão expirou/);
    assert.match(describeAvatarSaveStatus(403), /permissão/);
    assert.match(describeAvatarSaveStatus(404), /Perfil não encontrado/);
    assert.match(describeAvatarSaveStatus(400), /Não foi possível salvar a foto/);
    assert.match(describeAvatarSaveStatus(undefined), /Não foi possível salvar a foto/);
  });
});
