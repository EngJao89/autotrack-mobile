import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
  CurrentMechanicProfileValues,
  EditMechanicProfileFields,
  EditMechanicProfileValues,
} from './editMechanicProfile';
import {
  buildCreateMechanicProfileBody,
  buildMechanicProfilePatch,
  isMechanicEditDirty,
  isMechanicProfileMissing,
  parseEditMechanicProfileFields,
  parseSpecialtiesInput,
  specialtiesToInput,
  toEditMechanicFields,
  mechanicFieldErrorsFromApi,
} from './editMechanicProfile';

const savedProfile: CurrentMechanicProfileValues = {
  displayName: 'Oficina Centro',
  phone: '+5511999999999',
  document: '11222333000181',
  documentType: 'CNPJ',
  city: 'São Paulo',
  serviceAddress: 'Rua das Oficinas, 100',
  specialties: ['motor', 'freios'],
  description: 'Atendimento geral',
};

const savedFields: EditMechanicProfileFields = {
  displayName: 'Oficina Centro',
  phone: '(11) 99999-9999',
  document: '11.222.333/0001-81',
  city: 'São Paulo',
  serviceAddress: 'Rua das Oficinas, 100',
  specialties: 'motor, freios',
  description: 'Atendimento geral',
};

function validValues(
  overrides: Partial<EditMechanicProfileValues> = {}
): EditMechanicProfileValues {
  return {
    displayName: 'Oficina Centro',
    phone: '+5511999999999',
    document: '11222333000181',
    documentType: 'CNPJ',
    city: 'São Paulo',
    serviceAddress: 'Rua das Oficinas, 100',
    specialties: ['motor', 'freios'],
    description: 'Atendimento geral',
    ...overrides,
  };
}

describe('toEditMechanicFields (ATP-59)', () => {
  it('maps an existing profile to masked input strings', () => {
    assert.deepEqual(toEditMechanicFields(savedProfile), savedFields);
  });

  it('returns empty fields when creating', () => {
    assert.deepEqual(toEditMechanicFields(null), {
      displayName: '',
      phone: '',
      document: '',
      city: '',
      serviceAddress: '',
      specialties: '',
      description: '',
    });
  });
});

describe('parseSpecialtiesInput (ATP-59)', () => {
  it('splits, trims and dedupes specialties', () => {
    assert.deepEqual(parseSpecialtiesInput(' motor, Freios, motor ,elétrica '), [
      'motor',
      'Freios',
      'elétrica',
    ]);
  });

  it('returns empty for blank input', () => {
    assert.deepEqual(parseSpecialtiesInput('  ,  '), []);
  });
});

describe('specialtiesToInput (ATP-59)', () => {
  it('joins with comma+space', () => {
    assert.equal(specialtiesToInput(['motor', 'freios']), 'motor, freios');
  });
});

describe('isMechanicEditDirty (ATP-59)', () => {
  it('is false when nothing changed', () => {
    assert.equal(isMechanicEditDirty(savedFields, { ...savedFields }), false);
  });

  it('is true when any field changed', () => {
    assert.equal(isMechanicEditDirty(savedFields, { ...savedFields, city: 'Campinas' }), true);
  });
});

describe('parseEditMechanicProfileFields (ATP-59)', () => {
  it('returns API values for a valid form', () => {
    const result = parseEditMechanicProfileFields(savedFields);
    assert.deepEqual(result, { ok: true, values: validValues() });
  });

  it('requires displayName', () => {
    const result = parseEditMechanicProfileFields({ ...savedFields, displayName: ' ' });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.displayName);
    }
  });

  it('maps empty optional fields to null / empty specialties', () => {
    const result = parseEditMechanicProfileFields({
      displayName: 'Oficina Centro',
      phone: '',
      document: '',
      city: '',
      serviceAddress: '',
      specialties: '',
      description: '',
    });
    assert.deepEqual(result, {
      ok: true,
      values: validValues({
        phone: null,
        document: null,
        documentType: null,
        city: null,
        serviceAddress: null,
        specialties: [],
        description: null,
      }),
    });
  });

  it('rejects too many specialties', () => {
    const many = Array.from({ length: 11 }, (_, i) => `esp${i}`).join(', ');
    const result = parseEditMechanicProfileFields({ ...savedFields, specialties: many });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.specialties);
    }
  });
});

describe('buildCreateMechanicProfileBody / buildMechanicProfilePatch (ATP-59)', () => {
  it('builds a create body with all fields', () => {
    assert.deepEqual(buildCreateMechanicProfileBody(validValues()), {
      displayName: 'Oficina Centro',
      phone: '+5511999999999',
      document: '11222333000181',
      documentType: 'CNPJ',
      city: 'São Paulo',
      serviceAddress: 'Rua das Oficinas, 100',
      specialties: ['motor', 'freios'],
      description: 'Atendimento geral',
    });
  });

  it('returns only changed fields on patch', () => {
    const patch = buildMechanicProfilePatch(
      savedProfile,
      validValues({ city: 'Campinas', specialties: [] })
    );
    assert.deepEqual(patch, { city: 'Campinas', specialties: null });
  });

  it('returns empty patch when nothing changed', () => {
    assert.deepEqual(buildMechanicProfilePatch(savedProfile, validValues()), {});
  });
});

describe('mechanicFieldErrorsFromApi (ATP-59)', () => {
  it('maps documentType under document and joins messages', () => {
    const errors = mechanicFieldErrorsFromApi([
      { field: 'documentType', messages: ['inválido'] },
      { field: 'displayName', messages: ['curto'] },
    ]);
    assert.equal(errors.document, 'inválido');
    assert.equal(errors.displayName, 'curto');
  });
});

describe('isMechanicProfileMissing (ATP-59)', () => {
  it('is true only for missing status', () => {
    assert.equal(isMechanicProfileMissing('missing'), true);
    assert.equal(isMechanicProfileMissing('ready'), false);
    assert.equal(isMechanicProfileMissing('error'), false);
  });
});
