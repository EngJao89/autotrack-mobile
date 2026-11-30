import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  avatarSource,
  displayOrFallback,
  documentLabel,
  formatDocument,
  formatPhone,
  maskSensitive,
  PROFILE_FALLBACK,
} from './format';

describe('formatDocument (ATP-49 contract: digits only)', () => {
  it('formats an 11-digit CPF', () => {
    assert.equal(formatDocument('52998224725'), '529.982.247-25');
  });

  it('formats a 14-digit CNPJ', () => {
    assert.equal(formatDocument('11222333000181'), '11.222.333/0001-81');
  });

  it('is idempotent for already formatted values', () => {
    assert.equal(formatDocument('529.982.247-25'), '529.982.247-25');
  });

  it('returns unknown shapes as received and null when missing', () => {
    assert.equal(formatDocument('12345'), '12345');
    assert.equal(formatDocument(null), null);
    assert.equal(formatDocument('  '), null);
  });

  it('keeps the mask readable after formatting', () => {
    assert.equal(maskSensitive(formatDocument('52998224725')), '•••.•••.•••-25');
  });
});

describe('formatPhone (ATP-49 contract: E.164)', () => {
  it('formats a Brazilian mobile number', () => {
    assert.equal(formatPhone('+5511999999999'), '+55 (11) 99999-9999');
  });

  it('formats a Brazilian landline number', () => {
    assert.equal(formatPhone('+551133334444'), '+55 (11) 3333-4444');
  });

  it('returns other shapes as received and null when missing', () => {
    assert.equal(formatPhone('+14155552671'), '+14155552671');
    assert.equal(formatPhone(null), null);
    assert.equal(formatPhone(''), null);
  });
});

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
