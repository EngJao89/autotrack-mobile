import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { useRouter, useSegments, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { Button, Card, Loading, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { useAuth } from './AuthProvider';
import { appRoleFromProfile } from './lib/appRole';
import { resolveAuthDestination, type AuthRouteGroup } from './lib/resolveAuthDestination';

const CHOOSE_ROLE_HREF = '/(auth)/choose-role' as Href;
const OWNER_HOME_HREF = '/(tabs)' as Href;
const MECHANIC_HOME_HREF = '/(mechanic)' as Href;
const LOGIN_HREF = '/(auth)/login' as Href;

/**
 * Route guard for Expo Router (ATP-58).
 * Gates on Firebase auth, profile sync, first-time role selection, and role-based homes.
 * Lives in the auth feature so `src/app` only composes providers.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  const { status, profile, profileStatus, profileError, pendingRoleSelection, refreshProfile } =
    useAuth();
  const segments = useSegments();
  const router = useRouter();

  const routeGroup = (segments[0] ?? null) as AuthRouteGroup;
  const authScreen = routeGroup === '(auth)' ? ((segments[1] as string | undefined) ?? null) : null;
  const role = profile ? appRoleFromProfile(profile) : null;

  const destination = resolveAuthDestination({
    authStatus: status,
    profileStatus,
    pendingRoleSelection,
    role,
    routeGroup,
    authScreen,
  });

  useEffect(() => {
    switch (destination.type) {
      case 'login':
        router.replace(LOGIN_HREF);
        break;
      case 'choose-role':
        router.replace(CHOOSE_ROLE_HREF);
        break;
      case 'owner-home':
        router.replace(OWNER_HOME_HREF);
        break;
      case 'mechanic-home':
        router.replace(MECHANIC_HOME_HREF);
        break;
      default:
        break;
    }
  }, [destination.type, router]);

  useEffect(() => {
    if (status !== 'loading' && profileStatus !== 'loading' && profileStatus !== 'idle') {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [status, profileStatus]);

  if (destination.type === 'wait' && status === 'loading') {
    return <Loading fullScreen label="Verificando sessão…" />;
  }

  if (
    destination.type === 'wait' &&
    (profileStatus === 'loading' || profileStatus === 'idle') &&
    !profile
  ) {
    return <Loading fullScreen label="Carregando perfil…" />;
  }

  if (destination.type === 'profile-error') {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing[24],
          backgroundColor: theme.colors.background.canvas,
        }}
      >
        <Card elevated>
          <View style={{ gap: theme.spacing[16] }}>
            <Text variant="title">Não foi possível carregar seu perfil</Text>
            <Text variant="body" color="secondary">
              Sem o papel da conta não dá para abrir o app com segurança. Verifique a conexão e
              tente de novo — não assumimos um papel automaticamente.
            </Text>
            {profileError ? (
              <Text variant="bodySmall" color="error" accessibilityLiveRegion="polite">
                {profileError}
              </Text>
            ) : null}
            <Button label="Tentar novamente" onPress={() => void refreshProfile()} />
          </View>
        </Card>
      </View>
    );
  }

  return <>{children}</>;
}
