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
