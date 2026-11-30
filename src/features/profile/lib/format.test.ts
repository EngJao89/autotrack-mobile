import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  avatarSource,
  displayOrFallback,
  documentLabel,
  maskSensitive,
  PROFILE_FALLBACK,
} from './format';

describe('displayOrFallback (ATP-50)', () => {
  it('returns the fallback for null, undefined and blank values', () => {
    assert.equal(displayOrFallback(null), PROFILE_FALLBACK);
    assert.equal(displayOrFallback(undefined), PROFILE_FALLBACK);
    assert.equal(displayOrFallback('   '), PROFILE_FALLBACK);
  });

  it('returns trimmed values when present', () => {
    assert.equal(displayOrFallback('  (11) 99999-0000 '), '(11) 99999-0000');
  });
});

describe('maskSensitive (ATP-50)', () => {
  it('keeps only the last two alphanumeric chars of a CPF and preserves separators', () => {
    assert.equal(maskSensitive('123.456.789-09'), '•••.•••.•••-09');
  });

  it('masks a CNPJ keeping separators and the last two digits', () => {
    assert.equal(maskSensitive('12.345.678/0001-95'), '••.•••.•••/••••-95');
  });

  it('masks a CNH (alphanumeric) keeping the last two chars', () => {
    assert.equal(maskSensitive('12345678901'), '•••••••••01');
  });

  it('returns null for missing or blank values', () => {
    assert.equal(maskSensitive(null), null);
    assert.equal(maskSensitive(''), null);
    assert.equal(maskSensitive('  '), null);
  });

  it('does not mask values shorter than the visible tail', () => {
    assert.equal(maskSensitive('7'), '7');
    assert.equal(maskSensitive('42'), '42');
  });
});

describe('documentLabel (ATP-50)', () => {
  it('names the document type when it is known', () => {
    assert.equal(documentLabel('CPF'), 'Documento (CPF)');
    assert.equal(documentLabel('cnpj'), 'Documento (CNPJ)');
  });

  it('falls back to a generic label for unknown or missing types', () => {
    assert.equal(documentLabel(null), 'Documento');
    assert.equal(documentLabel('RG'), 'Documento');
  });
});

describe('avatarSource (ATP-50)', () => {
  it('uses the name for the provisional avatar', () => {
    assert.equal(avatarSource('João Ricardo', 'joao@example.com'), 'João Ricardo');
  });

  it('uses the e-mail when the name is missing', () => {
    assert.equal(avatarSource(null, 'joao@example.com'), 'joao@example.com');
    assert.equal(avatarSource('  ', 'joao@example.com'), 'joao@example.com');
  });
});
