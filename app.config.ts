import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic Expo config (ATP-70).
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

export default ({ config }: ConfigContext): ExpoConfig => {
  const isDev = resolveIsDevelopment();
  const appEnv = isDev ? 'development' : 'production';

  const basePlugins = (config.plugins ?? []).filter((plugin) => {
    if (plugin === 'expo-build-properties') return false;
    if (Array.isArray(plugin) && plugin[0] === 'expo-build-properties') return false;
    return true;
  });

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
      ...(typeof config.extra === 'object' && config.extra ? config.extra : {}),
      appEnv,
      appVariant: appEnv,
    },
  };
};
