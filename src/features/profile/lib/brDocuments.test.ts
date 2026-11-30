import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  brPhoneDigits,
  isValidBrPhone,
  isValidCnhFormat,
  isValidCnpj,
  isValidCpf,
  maskBrPhoneInput,
  maskCpfCnpjInput,
} from './brDocuments';

describe('isValidCpf (ATP-51)', () => {
  it('accepts a CPF with valid check digits', () => {
    assert.equal(isValidCpf('52998224725'), true);
  });

  it('rejects a wrong check digit', () => {
    assert.equal(isValidCpf('52998224726'), false);
  });

  it('rejects repeated digits even when check digits would match', () => {
    assert.equal(isValidCpf('11111111111'), false);
  });

  it('rejects the wrong length', () => {
    assert.equal(isValidCpf('5299822472'), false);
  });
});

describe('isValidCnpj (ATP-51)', () => {
  it('accepts a CNPJ with valid check digits', () => {
    assert.equal(isValidCnpj('11222333000181'), true);
  });

  it('rejects a wrong check digit', () => {
    assert.equal(isValidCnpj('11222333000182'), false);
  });

  it('rejects repeated digits', () => {
    assert.equal(isValidCnpj('00000000000000'), false);
  });
});

describe('isValidBrPhone (ATP-51)', () => {
  it('accepts a mobile with DDD and 9 after the area code', () => {
    assert.equal(isValidBrPhone('11999999999'), true);
  });

  it('accepts a landline with DDD and 2-5 after the area code', () => {
    assert.equal(isValidBrPhone('1133334444'), true);
  });

  it('rejects an 11-digit number without 9 after the area code', () => {
    assert.equal(isValidBrPhone('11888884444'), false);
  });

  it('rejects a DDD starting with 0 and wrong lengths', () => {
    assert.equal(isValidBrPhone('01999999999'), false);
    assert.equal(isValidBrPhone('119999'), false);
  });
});

describe('isValidCnhFormat (ATP-51)', () => {
  it('requires exactly 11 digits', () => {
    assert.equal(isValidCnhFormat('12345678901'), true);
    assert.equal(isValidCnhFormat('1234567890'), false);
    assert.equal(isValidCnhFormat('1234567890a'), false);
  });
});

describe('brPhoneDigits', () => {
  it('strips +55 from a pasted E.164 value', () => {
    assert.equal(brPhoneDigits('+5511999999999'), '11999999999');
    assert.equal(brPhoneDigits('+55 (11) 99999-9999'), '11999999999');
  });

  it('keeps national digits as they are', () => {
    assert.equal(brPhoneDigits('(11) 99999-9999'), '11999999999');
  });
});

describe('maskCpfCnpjInput (ATP-51)', () => {
  it('formats a full CPF', () => {
    assert.equal(maskCpfCnpjInput('52998224725'), '529.982.247-25');
  });

  it('formats a CPF while typing', () => {
    assert.equal(maskCpfCnpjInput('5'), '5');
    assert.equal(maskCpfCnpjInput('529'), '529');
    assert.equal(maskCpfCnpjInput('529982'), '529.982');
    assert.equal(maskCpfCnpjInput('5299822'), '529.982.2');
  });

  it('switches to the CNPJ shape above 11 digits', () => {
    assert.equal(maskCpfCnpjInput('11222333000181'), '11.222.333/0001-81');
    assert.equal(maskCpfCnpjInput('112223330001'), '11.222.333/0001');
  });

  it('strips non-digits from pasted formatted values and caps at 14 digits', () => {
    assert.equal(maskCpfCnpjInput('529.982.247-25'), '529.982.247-25');
    assert.equal(maskCpfCnpjInput('112223330001819999'), '11.222.333/0001-81');
  });

  it('returns an empty string for empty input', () => {
    assert.equal(maskCpfCnpjInput(''), '');
    assert.equal(maskCpfCnpjInput(null), '');
  });
});

describe('maskBrPhoneInput (ATP-51)', () => {
  it('formats a mobile number', () => {
    assert.equal(maskBrPhoneInput('11999999999'), '(11) 99999-9999');
  });

  it('formats a landline number', () => {
    assert.equal(maskBrPhoneInput('1133334444'), '(11) 3333-4444');
  });

  it('formats progressively while typing', () => {
    assert.equal(maskBrPhoneInput('1'), '(1');
    assert.equal(maskBrPhoneInput('11'), '(11)');
    assert.equal(maskBrPhoneInput('119'), '(11) 9');
    assert.equal(maskBrPhoneInput('11999999'), '(11) 9999-99');
    assert.equal(maskBrPhoneInput('11999999999'), '(11) 99999-9999');
  });

  it('accepts an E.164 value and returns the national mask', () => {
    assert.equal(maskBrPhoneInput('+5511999999999'), '(11) 99999-9999');
  });

  it('returns an empty string for empty input', () => {
    assert.equal(maskBrPhoneInput(''), '');
    assert.equal(maskBrPhoneInput(undefined), '');
  });
});
