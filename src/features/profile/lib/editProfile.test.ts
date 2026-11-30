import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { CurrentProfileValues, EditProfileFields, EditProfileValues } from './editProfile';
import {
  buildProfilePatch,
  fieldErrorsFromApi,
  isEditDirty,
  parseEditProfileFields,
  toEditFields,
} from './editProfile';

const savedProfile: CurrentProfileValues = {
  name: 'Maria Silva',
  phone: '+5511999999999',
  document: '52998224725',
  documentType: 'CPF',
  cnh: '12345678901',
};

const savedFields: EditProfileFields = {
  name: 'Maria Silva',
  phone: '(11) 99999-9999',
  document: '529.982.247-25',
  cnh: '12345678901',
};

function validValues(overrides: Partial<EditProfileValues> = {}): EditProfileValues {
  return {
    name: 'Maria Silva',
    phone: '+5511999999999',
    document: '52998224725',
    documentType: 'CPF',
    cnh: '12345678901',
    ...overrides,
  };
}

describe('toEditFields (ATP-51)', () => {
  it('shows the profile as masked input strings', () => {
    assert.deepEqual(toEditFields(savedProfile), savedFields);
  });

  it('keeps empty values empty and handles null profile fields', () => {
    assert.deepEqual(
      toEditFields({ name: null, phone: null, document: null, documentType: null, cnh: null }),
      { name: '', phone: '', document: '', cnh: '' }
    );
  });
});

describe('isEditDirty (ATP-51)', () => {
  it('is false when nothing changed', () => {
    assert.equal(isEditDirty(savedFields, { ...savedFields }), false);
  });

  it('is true when any field changed', () => {
    assert.equal(isEditDirty(savedFields, { ...savedFields, cnh: '' }), true);
  });
});

describe('parseEditProfileFields (ATP-51)', () => {
  it('returns API values for a valid form (phone as E.164, CPF type inferred)', () => {
    const result = parseEditProfileFields(savedFields);
    assert.deepEqual(result, { ok: true, values: validValues() });
  });

  it('infers CNPJ from 14 digits', () => {
    const result = parseEditProfileFields({
      ...savedFields,
      document: '11.222.333/0001-81',
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.values.documentType, 'CNPJ');
      assert.equal(result.values.document, '11222333000181');
    }
  });

  it('maps empty optional fields to null so the server clears them', () => {
    const result = parseEditProfileFields({ name: 'Maria', phone: '', document: '', cnh: '' });
    assert.deepEqual(result, {
      ok: true,
      values: { name: 'Maria', phone: null, document: null, documentType: null, cnh: null },
    });
  });

  it('requires a name after trimming', () => {
    const result = parseEditProfileFields({ ...savedFields, name: '   ' });
    assert.deepEqual(result, { ok: false, errors: { name: 'Informe seu nome.' } });
  });

  it('collects field errors for invalid phone, document and CNH', () => {
    const result = parseEditProfileFields({
      name: 'Maria',
      phone: '(11) 88888-8888',
      document: '529.982.247-26',
      cnh: '123',
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.deepEqual(Object.keys(result.errors).sort(), ['cnh', 'document', 'phone']);
      assert.match(result.errors.document ?? '', /CPF inválido/);
      assert.match(result.errors.cnh ?? '', /11 dígitos/);
    }
  });

  it('rejects a document that is neither 11 nor 14 digits', () => {
    const result = parseEditProfileFields({ ...savedFields, document: '1234' });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.errors.document ?? '', /CPF \(11 dígitos\) ou CNPJ \(14 dígitos\)/);
    }
  });
});

describe('buildProfilePatch (ATP-51)', () => {
  it('returns an empty patch when nothing changed', () => {
    assert.deepEqual(buildProfilePatch(savedProfile, validValues()), {});
  });

  it('sends only the changed fields', () => {
    const patch = buildProfilePatch(savedProfile, validValues({ name: 'Maria Souza' }));
    assert.deepEqual(patch, { name: 'Maria Souza' });
  });

  it('sends null to clear a field the user emptied', () => {
    const patch = buildProfilePatch(
      savedProfile,
      validValues({ cnh: null, document: null, documentType: null })
    );
    assert.deepEqual(patch, { cnh: null, document: null, documentType: null });
  });

  it('sends the phone in E.164 when it changed', () => {
    const patch = buildProfilePatch(
      { ...savedProfile, phone: null },
      validValues({ phone: '+5511999999999' })
    );
    assert.deepEqual(patch, { phone: '+5511999999999' });
  });

  it('sends the document type when the document changes to another kind', () => {
    const patch = buildProfilePatch(
      savedProfile,
      validValues({ document: '11222333000181', documentType: 'CNPJ' })
    );
    assert.deepEqual(patch, { document: '11222333000181', documentType: 'CNPJ' });
  });

  it('never includes immutable fields such as e-mail or ids', () => {
    const patch = buildProfilePatch(savedProfile, validValues({ name: 'Outro' }));
    assert.equal('email' in patch, false);
    assert.equal('id' in patch, false);
    assert.equal('firebaseUid' in patch, false);
  });
});

describe('fieldErrorsFromApi (ATP-51)', () => {
  it('maps API field names to the form inputs', () => {
    const result = fieldErrorsFromApi([
      { field: 'phone', messages: ['phone must be a valid E.164 number'] },
      { field: 'documentType', messages: ['documentType must be CPF or CNPJ'] },
      { field: 'cnh', messages: ['cnh must be digits only'] },
    ]);
    assert.deepEqual(result, {
      phone: 'phone must be a valid E.164 number',
      document: 'documentType must be CPF or CNPJ',
      cnh: 'cnh must be digits only',
    });
  });

  it('joins messages for the same input and ignores unknown fields', () => {
    const result = fieldErrorsFromApi([
      { field: 'document', messages: ['invalid', 'already in use'] },
      { field: 'email', messages: ['immutable'] },
    ]);
    assert.deepEqual(result, { document: 'invalid already in use' });
  });
});
