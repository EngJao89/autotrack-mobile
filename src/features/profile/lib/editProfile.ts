/**
 * Pure logic for the profile edit form (ATP-51).
 * Field strings are what the inputs show (masked). API values are digits / E.164 / null.
 * No React Native imports — unit-testable with `node --test`.
 */

import type { ApiFieldError } from '@/services/api/errors';
import type { UpdateUserInput, UserDocumentType } from '@/services/api/types';

import {
  brPhoneDigits,
  digitsOnly,
  isValidBrPhone,
  isValidCnhFormat,
  isValidCnpj,
  isValidCpf,
  maskBrPhoneInput,
  maskCpfCnpjInput,
} from './brDocuments';

export type EditProfileField = 'name' | 'phone' | 'document' | 'cnh';

export type EditProfileFields = Record<EditProfileField, string>;

export type EditProfileFieldErrors = Partial<Record<EditProfileField, string>>;

/** Values the API accepts after validation and normalization. `null` clears a field. */
export type EditProfileValues = {
  name: string;
  phone: string | null;
  document: string | null;
  documentType: UserDocumentType | null;
  cnh: string | null;
};

/** Profile values used to compare against the form (both sides normalized). */
export type CurrentProfileValues = {
  name: string | null;
  phone: string | null;
  document: string | null;
  documentType: string | null;
  cnh: string | null;
};

export type ParseEditProfileResult =
  { ok: true; values: EditProfileValues } | { ok: false; errors: EditProfileFieldErrors };

const E164_BR = /^\+55(\d{10,11})$/;

function nullIfBlank(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Builds the initial input strings from the profile (E.164 phone and digit-only document/CNH). */
export function toEditFields(profile: CurrentProfileValues): EditProfileFields {
  const phone = (profile.phone ?? '').replace(/\s/g, '');
  const brPhone = E164_BR.exec(phone);

  return {
    name: profile.name?.trim() ?? '',
    phone: brPhone ? maskBrPhoneInput(brPhone[1]) : (profile.phone ?? ''),
    document: maskCpfCnpjInput(profile.document),
    cnh: digitsOnly(profile.cnh),
  };
}

/** `true` when any input differs from the snapshot taken when the form opened. */
export function isEditDirty(initial: EditProfileFields, current: EditProfileFields): boolean {
  return (Object.keys(initial) as EditProfileField[]).some((key) => initial[key] !== current[key]);
}

/**
 * Validates the form and produces the full desired state.
 * Empty optional fields become `null` (clear on the server); name is required.
 */
export function parseEditProfileFields(fields: EditProfileFields): ParseEditProfileResult {
  const errors: EditProfileFieldErrors = {};

  const name = fields.name.trim();
  if (!name) {
    errors.name = 'Informe seu nome.';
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

  let cnh: string | null = null;
  const cnhDigits = digitsOnly(fields.cnh);
  if (cnhDigits) {
    if (isValidCnhFormat(cnhDigits)) {
      cnh = cnhDigits;
    } else {
      errors.cnh = 'A CNH deve ter 11 dígitos.';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, values: { name, phone, document, documentType, cnh } };
}

function normalizedDigits(value: string | null | undefined): string | null {
  const digits = digitsOnly(value);
  return digits ? digits : null;
}

/**
 * PATCH body with only the fields that changed (ATP-49 contract: unsent fields stay as they are).
 * Returns `{}` when nothing changed, so the caller can skip the request.
 */
export function buildProfilePatch(
  current: CurrentProfileValues,
  next: EditProfileValues
): UpdateUserInput {
  const patch: UpdateUserInput = {};

  if ((current.name?.trim() ?? '') !== next.name) {
    patch.name = next.name;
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
  if (normalizedDigits(current.cnh) !== next.cnh) {
    patch.cnh = next.cnh;
  }

  return patch;
}

/** Maps `ApiError.fieldErrors` (API field names) to the form inputs. `documentType` shows under the document. */
export function fieldErrorsFromApi(fieldErrors: ApiFieldError[]): EditProfileFieldErrors {
  const result: EditProfileFieldErrors = {};

  for (const { field, messages } of fieldErrors) {
    const target = targetFieldFor(field);
    if (!target || messages.length === 0) continue;
    const joined = messages.join(' ');
    result[target] = result[target] ? `${result[target]} ${joined}` : joined;
  }

  return result;
}

function targetFieldFor(apiField: string): EditProfileField | null {
  switch (apiField) {
    case 'name':
      return 'name';
    case 'phone':
      return 'phone';
    case 'document':
    case 'documentType':
      return 'document';
    case 'cnh':
      return 'cnh';
    default:
      return null;
  }
}
