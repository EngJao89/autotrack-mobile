import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

import { getTabIcon } from './navigation/tabIcons';

export default function MechanicTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];
  const home = getTabIcon('mechanic-home');
  const vehicles = getTabIcon('vehicles');
  const profile = getTabIcon('profile');

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{home.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={home.sf} md={home.md} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="vehicles">
        <NativeTabs.Trigger.Label>{vehicles.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={vehicles.sf} md={vehicles.md} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{profile.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={profile.sf} md={profile.md} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
