/** Normalize invite input: strip separators/spaces and uppercase (API is case/separator-insensitive). */
export function normalizeInviteCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

/** Display as `XXXXX-XXXXX` when length is 10; otherwise return the normalized string. */
export function formatInviteCodeDisplay(raw: string): string {
  const normalized = normalizeInviteCode(raw);
  if (normalized.length === 10) {
    return `${normalized.slice(0, 5)}-${normalized.slice(5)}`;
  }
  return normalized;
}

/** Client-side gate before calling the API (length 8–32 after normalize). */
export function isValidInviteCodeInput(raw: string): boolean {
  const normalized = normalizeInviteCode(raw);
  return normalized.length >= 8 && normalized.length <= 32;
}
