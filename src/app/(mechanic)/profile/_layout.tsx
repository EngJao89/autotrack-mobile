import { Stack } from 'expo-router';

export default function MechanicProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="edit" />
      <Stack.Screen name="account" />
      <Stack.Screen name="privacy" />
      <Stack.Screen name="links" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
