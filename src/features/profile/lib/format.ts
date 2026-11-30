/**
 * Pure helpers for the profile screen (ATP-50).
 * No React Native imports — unit-testable with `node --test`.
 */

export const PROFILE_FALLBACK = 'Não informado';

const MASK_CHAR = '•';
const ALNUM = /[A-Za-z0-9]/;

/** Trims and returns the value, or the fallback when empty / missing. */
export function displayOrFallback(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : PROFILE_FALLBACK;
}

/**
 * Masks every alphanumeric char except the last `visibleTail`, keeping separators
 * (`.`, `-`, `/`, spaces) so the shape stays readable.
 * Returns `null` for missing values so the caller can show the fallback instead.
 */
export function maskSensitive(value: string | null | undefined, visibleTail = 2): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const positions: number[] = [];
  for (let i = 0; i < trimmed.length; i += 1) {
    if (ALNUM.test(trimmed[i])) positions.push(i);
  }

  const hideCount = Math.max(0, positions.length - visibleTail);
  const hidden = new Set(positions.slice(0, hideCount));

  return trimmed
    .split('')
    .map((char, index) => (hidden.has(index) ? MASK_CHAR : char))
    .join('');
}

/**
 * Formats the API document (digits only) as CPF `000.000.000-00` or CNPJ `00.000.000/0000-00`.
 * Unknown shapes are returned trimmed, as received. `null` for missing values.
 */
export function formatDocument(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const digits = trimmed.replace(/\D/g, '');

  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 14) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  }
  return trimmed;
}

/**
 * Formats a Brazilian E.164 phone (`+5511999999999`) as `+55 (11) 99999-9999`.
 * Other countries / shapes are returned trimmed. `null` for missing values.
 */
export function formatPhone(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const match = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(trimmed.replace(/[\s()-]/g, ''));
  if (!match) return trimmed;

  const [, area, first, last] = match;
  return `+55 (${area}) ${first}-${last}`;
}

/** Label for the document row, e.g. `CPF` / `CNPJ`; generic when the type is unknown. */
export function documentLabel(documentType: string | null | undefined): string {
  const type = documentType?.trim().toUpperCase();
  return type === 'CPF' || type === 'CNPJ' ? `Documento (${type})` : 'Documento';
}

/** Initial source for the provisional avatar: name first, e-mail as fallback. */
export function avatarSource(name: string | null | undefined, email: string): string {
  const trimmedName = name?.trim();
  return trimmedName ? trimmedName : email;
}
