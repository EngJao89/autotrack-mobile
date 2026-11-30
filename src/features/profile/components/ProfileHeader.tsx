import { View } from 'react-native';

import { Avatar, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { avatarSource, displayOrFallback } from '../lib/format';

export type ProfileHeaderProps = {
  name: string | null;
  email: string;
};

/** Identity header: provisional initials avatar, name and e-mail. */
export function ProfileHeader({ name, email }: ProfileHeaderProps) {
  const theme = useAppTheme();

  return (
    <View style={{ alignItems: 'center', gap: theme.spacing[12] }}>
      <Avatar name={avatarSource(name, email)} size="lg" testID="profile-avatar" />
      <View style={{ alignItems: 'center', gap: theme.spacing[4] }}>
        <Text variant="subtitle" testID="profile-name">
          {displayOrFallback(name)}
        </Text>
        <Text variant="body" color="secondary" testID="profile-email">
          {displayOrFallback(email)}
        </Text>
      </View>
    </View>
  );
}
