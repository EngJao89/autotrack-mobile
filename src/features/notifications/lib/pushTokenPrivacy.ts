/**
 * Safe token helpers for logs / UI (ATP-67 — never log the full Expo push token).
 */

export function maskPushToken(token: string): string {
  const trimmed = token.trim();
  if (trimmed.length <= 12) {
    return '***';
  }
  const suffix = trimmed.slice(-6);
  const prefixMatch = /^(ExponentPushToken|ExpoPushToken)/.exec(trimmed);
  const prefix = prefixMatch?.[1] ?? 'PushToken';
  return `${prefix}[…${suffix}]`;
}

export function samePushToken(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return a.trim() === b.trim();
}
