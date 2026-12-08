import { Stack } from 'expo-router';

export default function MechanicVehiclesLayout() {
  return (
    <Stack screenOptions={{ headerShadowVisible: false }}>
      <Stack.Screen name="index" options={{ title: 'Veículos', headerShown: false }} />
      <Stack.Screen name="[vehicleId]" options={{ headerShown: false }} />
    </Stack>
  );
}
