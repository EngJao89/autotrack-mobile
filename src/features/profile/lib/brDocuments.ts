/**
 * Brazilian document, phone and CNH helpers for the profile edit form (ATP-51).
 * Pure functions (no React Native imports) — unit-testable with `node --test`.
 *
 * Validation here is a client-side guard. The API is the final source of truth (400/409).
 */

export function digitsOnly(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

function allSameDigit(digits: string): boolean {
  return /^(\d)\1+$/.test(digits);
}

function cpfCheckDigit(base: string): number {
  // Weights go 10..2 for the first check digit and 11..2 for the second one.
  let sum = 0;
  for (let i = 0; i < base.length; i += 1) {
    sum += Number(base[i]) * (base.length + 1 - i);
  }
  const rest = (sum * 10) % 11;
  return rest === 10 ? 0 : rest;
}

/** CPF with check digits (`11` digits). */
export function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || allSameDigit(digits)) return false;
  const first = cpfCheckDigit(digits.slice(0, 9));
  const second = cpfCheckDigit(digits.slice(0, 10));
  return first === Number(digits[9]) && second === Number(digits[10]);
}

const CNPJ_WEIGHTS_FIRST = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_WEIGHTS_SECOND = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function cnpjCheckDigit(base: string, weights: number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i += 1) {
    sum += Number(base[i]) * weights[i];
  }
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

/** CNPJ with check digits (`14` digits). */
export function isValidCnpj(digits: string): boolean {
  if (!/^\d{14}$/.test(digits) || allSameDigit(digits)) return false;
  const first = cnpjCheckDigit(digits.slice(0, 12), CNPJ_WEIGHTS_FIRST);
  const second = cnpjCheckDigit(digits.slice(0, 13), CNPJ_WEIGHTS_SECOND);
  return first === Number(digits[12]) && second === Number(digits[13]);
}

/**
 * Brazilian national phone without country code: DDD + number.
 * Mobile: 11 digits, 9 after the DDD. Landline: 10 digits, 2–5 after the DDD.
 */
export function isValidBrPhone(digits: string): boolean {
  if (!/^\d{10,11}$/.test(digits)) return false;
  if (digits[0] === '0') return false;
  if (digits.length === 11) return digits[2] === '9';
  return digits[2] >= '2' && digits[2] <= '5';
}

/** CNH is 11 digits. The server rule is the final check. */
export function isValidCnhFormat(digits: string): boolean {
  return /^\d{11}$/.test(digits);
}

/**
 * National digits of a phone typed or stored as text.
 * Accepts `+55` prefixes so pasted E.164 values normalize to DDD + number.
 */
export function brPhoneDigits(value: string | null | undefined): string {
  const trimmed = (value ?? '').trim();
  const digits = digitsOnly(trimmed);
  const national = trimmed.startsWith('+55') ? digits.slice(2) : digits;
  return national.slice(0, 11);
}

/** Formats CPF progressively: `529.982.247-25`. */
function formatCpf(digits: string): string {
  let out = digits.slice(0, 3);
  if (digits.length > 3) out += `.${digits.slice(3, 6)}`;
  if (digits.length > 6) out += `.${digits.slice(6, 9)}`;
  if (digits.length > 9) out += `-${digits.slice(9, 11)}`;
  return out;
}

/** Formats CNPJ progressively: `11.222.333/0001-81`. */
function formatCnpj(digits: string): string {
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += `.${digits.slice(2, 5)}`;
  if (digits.length > 5) out += `.${digits.slice(5, 8)}`;
  if (digits.length > 8) out += `/${digits.slice(8, 12)}`;
  if (digits.length > 12) out += `-${digits.slice(12, 14)}`;
  return out;
}

/**
 * Input mask for CPF/CNPJ: up to 11 digits uses the CPF shape, 12–14 the CNPJ shape.
 * Non-digits are stripped, so pasted formatted values work too.
 */
export function maskCpfCnpjInput(value: string | null | undefined): string {
  const digits = digitsOnly(value).slice(0, 14);
  return digits.length <= 11 ? formatCpf(digits) : formatCnpj(digits);
}

/** Input mask for a Brazilian phone: `(11) 99999-9999` or `(11) 9999-9999`. */
export function maskBrPhoneInput(value: string | null | undefined): string {
  const digits = brPhoneDigits(value);
  if (!digits) return '';

  const area = digits.slice(0, 2);
  const rest = digits.slice(2);
  // 11-digit numbers split 5/4 (mobile); 10-digit numbers split 4/4 (landline).
  const firstLength = digits.length > 10 ? 5 : 4;

  let out = `(${area}`;
  if (area.length === 2) out += ')';
  if (rest) {
    out += ` ${rest.slice(0, firstLength)}`;
    if (rest.length > firstLength) out += `-${rest.slice(firstLength)}`;
  }
  return out;
}
