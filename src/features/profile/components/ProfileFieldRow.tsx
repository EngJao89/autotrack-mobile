import { View } from 'react-native';

import { Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

export type ProfileFieldRowProps = {
  label: string;
  value: string;
  testID?: string;
};

/** Read-only label/value row used in the profile data sections. */
export function ProfileFieldRow({ label, value, testID }: ProfileFieldRowProps) {
  const theme = useAppTheme();

  return (
    <View testID={testID} style={{ gap: theme.spacing[4] }}>
      <Text variant="label" color="secondary">
        {label}
      </Text>
      <Text variant="body" accessibilityLabel={`${label}: ${value}`}>
        {value}
      </Text>
    </View>
  );
}
