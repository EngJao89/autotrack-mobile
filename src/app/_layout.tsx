import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { EnvironmentBadge } from '@/components/EnvironmentBadge';
import { AuthGate, AuthProvider } from '@/features/auth';
import { PushNotificationsLifecycle } from '@/features/notifications';
import { AppThemeProvider } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <AuthProvider>
        <PushNotificationsLifecycle />
        <AuthGate>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="(mechanic)" />
          </Stack>
        </AuthGate>
        <EnvironmentBadge />
      </AuthProvider>
    </AppThemeProvider>
  );
}
