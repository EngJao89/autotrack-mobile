import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic Expo config (ATP-70 + ATP-66).
 * Kept self-contained: Expo evaluates this file outside the Metro TS graph.
 * Runtime validation lives in `src/config/appEnvironment.ts`.
 */
function resolveIsDevelopment(): boolean {
  const candidate = (
    process.env.APP_VARIANT ??
    process.env.EAS_BUILD_PROFILE ??
    process.env.EXPO_PUBLIC_APP_ENV ??
    'development'
  )
    .trim()
    .toLowerCase();
  return candidate !== 'production' && candidate !== 'prod';
}

/**
 * EAS project UUID for Expo Push tokens (public).
 * Prefer EXPO_PUBLIC_EAS_PROJECT_ID; fall back to extra.eas.projectId from app.json if present.
 */
function resolveEasProjectId(extra: ExpoConfig['extra']): string | undefined {
  const fromEnv = (process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? '').trim();
  if (fromEnv) return fromEnv;
  const existing = (extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  return typeof existing === 'string' && existing.trim() ? existing.trim() : undefined;
}

/**
 * Path to google-services.json for FCM registration (ATP-66).
 * Set locally in `.env` or as an EAS **file** env var named GOOGLE_SERVICES_JSON
 * (build runner receives a filesystem path). Never commit the JSON file.
 */
function resolveGoogleServicesFile(): string | undefined {
  const fromEnv = (
    process.env.GOOGLE_SERVICES_JSON ??
    process.env.ANDROID_GOOGLE_SERVICES_FILE ??
    ''
  ).trim();
  return fromEnv || undefined;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const isDev = resolveIsDevelopment();
  const appEnv = isDev ? 'development' : 'production';
  const easProjectId = resolveEasProjectId(config.extra);
  const googleServicesFile = resolveGoogleServicesFile();

  const basePlugins = (config.plugins ?? []).filter((plugin) => {
    if (plugin === 'expo-build-properties') return false;
    if (Array.isArray(plugin) && plugin[0] === 'expo-build-properties') return false;
    return true;
  });

  const previousExtra =
    typeof config.extra === 'object' && config.extra ? { ...config.extra } : {};
  const previousEas =
    typeof previousExtra.eas === 'object' && previousExtra.eas
      ? { ...(previousExtra.eas as Record<string, unknown>) }
      : {};

  return {
    ...config,
    name: isDev ? 'AutoTrack Dev' : 'AutoTrack',
    slug: config.slug ?? 'autotrack-mobile',
    scheme: isDev ? 'autotrackmobile-dev' : 'autotrackmobile',
    ios: {
      ...config.ios,
      bundleIdentifier: isDev ? 'com.autotrack.mobile.dev' : 'com.autotrack.mobile',
      infoPlist: {
        ...(config.ios?.infoPlist ?? {}),
        ...(isDev
          ? {
              NSAppTransportSecurity: {
                NSAllowsLocalNetworking: true,
                NSExceptionDomains: {
                  localhost: {
                    NSExceptionAllowsInsecureHTTPLoads: true,
                    NSIncludesSubdomains: true,
                  },
                  '127.0.0.1': {
                    NSExceptionAllowsInsecureHTTPLoads: true,
                    NSIncludesSubdomains: false,
                  },
                },
              },
            }
          : {}),
      },
    },
    android: {
      ...config.android,
      package: isDev ? 'com.autotrack.mobile.dev' : 'com.autotrack.mobile',
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    plugins: [
      ...basePlugins,
      [
        'expo-build-properties',
        {
          android: {
            usesCleartextTraffic: isDev,
          },
        },
      ],
    ],
    extra: {
      ...previousExtra,
      appEnv,
      appVariant: appEnv,
      eas: {
        ...previousEas,
        ...(easProjectId ? { projectId: easProjectId } : {}),
      },
    },
  };
};
