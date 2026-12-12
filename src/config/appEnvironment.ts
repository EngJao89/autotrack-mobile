/**
 * App environment helpers (ATP-70).
 * Pure functions — safe for Node tests and for Expo app.config evaluation.
 */

export type AppEnvironment = 'development' | 'production';

export type ApiUrlValidation =
  | { ok: true; url: string }
  | {
      ok: false;
      code: 'MISSING' | 'INVALID' | 'LOCALHOST_IN_PRODUCTION' | 'INSECURE_IN_PRODUCTION';
      message: string;
    };

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '[::1]']);

export function normalizeAppEnvironment(value: string | undefined | null): AppEnvironment {
  const raw = (value ?? '').trim().toLowerCase();
  if (raw === 'production' || raw === 'prod') return 'production';
  // staging / preview / empty → treat as development until a dedicated stage exists
  return 'development';
}

/**
 * Resolve the active app environment from build/runtime vars.
 * Prefer APP_VARIANT (EAS / local scripts), then EXPO_PUBLIC_APP_ENV.
 */
export function resolveAppEnvironment(input?: {
  appVariant?: string | null;
  appEnv?: string | null;
  easBuildProfile?: string | null;
}): AppEnvironment {
  const candidate =
    input?.appVariant ??
    input?.easBuildProfile ??
    input?.appEnv ??
    (typeof process !== 'undefined' ? process.env.APP_VARIANT : undefined) ??
    (typeof process !== 'undefined' ? process.env.EAS_BUILD_PROFILE : undefined) ??
    (typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_APP_ENV : undefined);

  return normalizeAppEnvironment(candidate);
}

export function isDevelopmentEnvironment(env: AppEnvironment = resolveAppEnvironment()): boolean {
  return env === 'development';
}

export function isLocalApiHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (LOCAL_HOSTS.has(host)) return true;
  if (host.endsWith('.local')) return true;
  // Private LAN ranges commonly used for physical-device debugging
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  return false;
}

/**
 * Validate API base URL for the active environment.
 * Production must be HTTPS and must not target localhost / emulator loopback.
 */
export function validateApiUrl(
  rawUrl: string | undefined | null,
  appEnv: AppEnvironment
): ApiUrlValidation {
  const trimmed = (rawUrl ?? '').trim().replace(/\/$/, '');
  if (!trimmed) {
    return {
      ok: false,
      code: 'MISSING',
      message:
        'EXPO_PUBLIC_API_URL ausente. Defina a URL da autotrack-api para este ambiente (sem sufixo /v1).',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      code: 'INVALID',
      message: `EXPO_PUBLIC_API_URL inválida: "${trimmed}". Use uma URL absoluta (ex.: http://localhost:3333).`,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      code: 'INVALID',
      message: `EXPO_PUBLIC_API_URL usa protocolo não suportado (${parsed.protocol}). Use http ou https.`,
    };
  }

  if (appEnv === 'production') {
    if (parsed.protocol !== 'https:') {
      return {
        ok: false,
        code: 'INSECURE_IN_PRODUCTION',
        message:
          'Build de produção exige EXPO_PUBLIC_API_URL em HTTPS. HTTP/localhost são só para desenvolvimento.',
      };
    }
    if (isLocalApiHost(parsed.hostname)) {
      return {
        ok: false,
        code: 'LOCALHOST_IN_PRODUCTION',
        message:
          'Build de produção não pode apontar para localhost / emulador. Use a URL do Render (ou outro host HTTPS público).',
      };
    }
  }

  return { ok: true, url: trimmed };
}

/**
 * Android Emulator cannot reach the host machine via `localhost`.
 * Map loopback hosts to 10.0.2.2 while leaving LAN IPs and production URLs untouched.
 */
export function rewriteLocalhostForAndroidEmulator(apiUrl: string, platformOS: string): string {
  if (platformOS !== 'android') return apiUrl;
  try {
    const parsed = new URL(apiUrl);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      parsed.hostname = '10.0.2.2';
      return parsed.toString().replace(/\/$/, '');
    }
  } catch {
    return apiUrl;
  }
  return apiUrl;
}
