/**
 * Pure logic for the mechanic professional profile form (ATP-59 / API ATP-56).
 * Input strings are what the UI shows; API values are digits / E.164 / string[].
 * No React Native imports — unit-testable with `node --test`.
 */

import type { ApiFieldError } from '@/services/api/errors';
import type {
  CreateMechanicProfileInput,
  UpdateMechanicProfileInput,
  UserDocumentType,
} from '@/services/api/types';

import {
  brPhoneDigits,
  digitsOnly,
  isValidBrPhone,
  isValidCnpj,
  isValidCpf,
  maskBrPhoneInput,
  maskCpfCnpjInput,
} from './brDocuments';

export const MECHANIC_PROFILE_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 120,
  CITY_MAX: 120,
  SERVICE_ADDRESS_MAX: 240,
  DESCRIPTION_MAX: 2000,
  SPECIALTIES_MAX: 10,
  SPECIALTY_MIN: 1,
  SPECIALTY_MAX: 60,
} as const;

export type EditMechanicProfileField =
  'displayName' | 'phone' | 'document' | 'city' | 'serviceAddress' | 'specialties' | 'description';

export type EditMechanicProfileFields = Record<EditMechanicProfileField, string>;

export type EditMechanicProfileFieldErrors = Partial<Record<EditMechanicProfileField, string>>;

/** Normalized values ready for create/PATCH. `null` clears optional fields. */
export type EditMechanicProfileValues = {
  displayName: string;
  phone: string | null;
  document: string | null;
  documentType: UserDocumentType | null;
  city: string | null;
  serviceAddress: string | null;
  specialties: string[];
  description: string | null;
};

/** Snapshot used to compare against the form and to seed inputs. */
export type CurrentMechanicProfileValues = {
  displayName: string | null;
  phone: string | null;
  document: string | null;
  documentType: string | null;
  city: string | null;
  serviceAddress: string | null;
  specialties: string[];
  description: string | null;
};

export type ParseMechanicProfileResult =
  | { ok: true; values: EditMechanicProfileValues }
  | { ok: false; errors: EditMechanicProfileFieldErrors };

const E164_BR = /^\+55(\d{10,11})$/;

function nullIfBlank(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Parses a comma-separated specialties string into a trimmed unique-enough list. */
export function parseSpecialtiesInput(raw: string): string[] {
  if (!raw.trim()) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase('pt-BR');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export function specialtiesToInput(specialties: string[] | null | undefined): string {
  if (!specialties?.length) return '';
  return specialties.join(', ');
}

/** Builds initial input strings from an existing profile (or empty for create). */
export function toEditMechanicFields(
  profile: CurrentMechanicProfileValues | null
): EditMechanicProfileFields {
  if (!profile) {
    return {
      displayName: '',
      phone: '',
      document: '',
      city: '',
      serviceAddress: '',
      specialties: '',
      description: '',
    };
  }

  const phone = (profile.phone ?? '').replace(/\s/g, '');
  const brPhone = E164_BR.exec(phone);

  return {
    displayName: profile.displayName?.trim() ?? '',
    phone: brPhone ? maskBrPhoneInput(brPhone[1]) : (profile.phone ?? ''),
    document: maskCpfCnpjInput(profile.document),
    city: profile.city?.trim() ?? '',
    serviceAddress: profile.serviceAddress?.trim() ?? '',
    specialties: specialtiesToInput(profile.specialties),
    description: profile.description?.trim() ?? '',
  };
}

export function isMechanicEditDirty(
  initial: EditMechanicProfileFields,
  current: EditMechanicProfileFields
): boolean {
  return (Object.keys(initial) as EditMechanicProfileField[]).some(
    (key) => initial[key] !== current[key]
  );
}

/**
 * Validates the form. `displayName` is always required (create and edit).
 * Empty optional fields become `null` / `[]` so the server can clear them.
 */
export function parseEditMechanicProfileFields(
  fields: EditMechanicProfileFields
): ParseMechanicProfileResult {
  const errors: EditMechanicProfileFieldErrors = {};

  const displayName = fields.displayName.trim();
  if (!displayName) {
    errors.displayName = 'Informe o nome profissional ou da oficina.';
  } else if (displayName.length < MECHANIC_PROFILE_LIMITS.DISPLAY_NAME_MIN) {
    errors.displayName = `Use pelo menos ${MECHANIC_PROFILE_LIMITS.DISPLAY_NAME_MIN} caracteres.`;
  } else if (displayName.length > MECHANIC_PROFILE_LIMITS.DISPLAY_NAME_MAX) {
    errors.displayName = `Use no máximo ${MECHANIC_PROFILE_LIMITS.DISPLAY_NAME_MAX} caracteres.`;
  }

  let phone: string | null = null;
  const phoneDigits = brPhoneDigits(fields.phone);
  if (phoneDigits) {
    if (isValidBrPhone(phoneDigits)) {
      phone = `+55${phoneDigits}`;
    } else {
      errors.phone = 'Telefone inválido. Use DDD + número, ex.: (11) 99999-9999.';
    }
  }

  let document: string | null = null;
  let documentType: UserDocumentType | null = null;
  const documentDigits = digitsOnly(fields.document);
  if (documentDigits) {
    if (documentDigits.length === 11) {
      if (isValidCpf(documentDigits)) {
        document = documentDigits;
        documentType = 'CPF';
      } else {
        errors.document = 'CPF inválido. Confira os números.';
      }
    } else if (documentDigits.length === 14) {
      if (isValidCnpj(documentDigits)) {
        document = documentDigits;
        documentType = 'CNPJ';
      } else {
        errors.document = 'CNPJ inválido. Confira os números.';
      }
    } else {
      errors.document = 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).';
    }
  }

  const city = nullIfBlank(fields.city);
  if (city && city.length > MECHANIC_PROFILE_LIMITS.CITY_MAX) {
    errors.city = `Use no máximo ${MECHANIC_PROFILE_LIMITS.CITY_MAX} caracteres.`;
  }

  const serviceAddress = nullIfBlank(fields.serviceAddress);
  if (serviceAddress && serviceAddress.length > MECHANIC_PROFILE_LIMITS.SERVICE_ADDRESS_MAX) {
    errors.serviceAddress = `Use no máximo ${MECHANIC_PROFILE_LIMITS.SERVICE_ADDRESS_MAX} caracteres.`;
  }

  const specialties = parseSpecialtiesInput(fields.specialties);
  if (specialties.length > MECHANIC_PROFILE_LIMITS.SPECIALTIES_MAX) {
    errors.specialties = `Informe no máximo ${MECHANIC_PROFILE_LIMITS.SPECIALTIES_MAX} especialidades.`;
  } else {
    for (const item of specialties) {
      if (item.length > MECHANIC_PROFILE_LIMITS.SPECIALTY_MAX) {
        errors.specialties = `Cada especialidade deve ter no máximo ${MECHANIC_PROFILE_LIMITS.SPECIALTY_MAX} caracteres.`;
        break;
      }
    }
  }

  const description = nullIfBlank(fields.description);
  if (description && description.length > MECHANIC_PROFILE_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Use no máximo ${MECHANIC_PROFILE_LIMITS.DESCRIPTION_MAX} caracteres.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    values: {
      displayName,
      phone,
      document,
      documentType,
      city,
      serviceAddress,
      specialties,
      description,
    },
  };
}

function normalizedDigits(value: string | null | undefined): string | null {
  const digits = digitsOnly(value);
  return digits ? digits : null;
}

function sameSpecialties(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => item === b[index]);
}

/** Full body for `POST /v1/mechanic-profiles` (create). */
export function buildCreateMechanicProfileBody(
  values: EditMechanicProfileValues
): CreateMechanicProfileInput {
  return {
    displayName: values.displayName,
    phone: values.phone,
    document: values.document,
    documentType: values.documentType,
    city: values.city,
    serviceAddress: values.serviceAddress,
    specialties: values.specialties,
    description: values.description,
  };
}

/**
 * PATCH body with only changed fields. Returns `{}` when nothing changed.
 * Clearing specialties sends `null` (API maps to `[]`).
 */
export function buildMechanicProfilePatch(
  current: CurrentMechanicProfileValues,
  next: EditMechanicProfileValues
): UpdateMechanicProfileInput {
  const patch: UpdateMechanicProfileInput = {};

  if ((current.displayName?.trim() ?? '') !== next.displayName) {
    patch.displayName = next.displayName;
  }
  if (nullIfBlank(current.phone) !== next.phone) {
    patch.phone = next.phone;
  }
  if (normalizedDigits(current.document) !== next.document) {
    patch.document = next.document;
  }
  if (nullIfBlank(current.documentType)?.toUpperCase() !== next.documentType) {
    patch.documentType = next.documentType;
  }
  if (nullIfBlank(current.city) !== next.city) {
    patch.city = next.city;
  }
  if (nullIfBlank(current.serviceAddress) !== next.serviceAddress) {
    patch.serviceAddress = next.serviceAddress;
  }
  if (!sameSpecialties(current.specialties ?? [], next.specialties)) {
    patch.specialties = next.specialties.length > 0 ? next.specialties : null;
  }
  if (nullIfBlank(current.description) !== next.description) {
    patch.description = next.description;
  }

  return patch;
}

export function mechanicFieldErrorsFromApi(
  fieldErrors: ApiFieldError[]
): EditMechanicProfileFieldErrors {
  const result: EditMechanicProfileFieldErrors = {};

  for (const { field, messages } of fieldErrors) {
    const target = targetFieldFor(field);
    if (!target || messages.length === 0) continue;
    const joined = messages.join(' ');
    result[target] = result[target] ? `${result[target]} ${joined}` : joined;
  }

  return result;
}

function targetFieldFor(apiField: string): EditMechanicProfileField | null {
  switch (apiField) {
    case 'displayName':
      return 'displayName';
    case 'phone':
      return 'phone';
    case 'document':
    case 'documentType':
      return 'document';
    case 'city':
      return 'city';
    case 'serviceAddress':
      return 'serviceAddress';
    case 'specialties':
      return 'specialties';
    case 'description':
      return 'description';
    default:
      return null;
  }
}

/** True when the mechanic still needs to create a professional profile (no row yet). */
export function isMechanicProfileMissing(
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
): boolean {
  return status === 'missing';
}
