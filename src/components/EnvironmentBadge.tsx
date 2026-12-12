import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { env } from '@/config/env';
import { useAppTheme } from '@/theme';

/**
 * Discrete development-only cue (ATP-70). Hidden in production builds.
 */
export function EnvironmentBadge() {
  const theme = useAppTheme();

  if (!env.isDevelopment) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      accessibilityLabel="Ambiente de desenvolvimento"
      style={[
        styles.badge,
        {
          backgroundColor: `${theme.colors.feedback.warning}EE`,
          borderRadius: theme.radii.sm,
          paddingHorizontal: theme.spacing[8],
          paddingVertical: theme.spacing[4],
        },
      ]}
    >
      <Text variant="caption" weight="semibold" style={{ color: theme.colors.text.inverse }}>
        DEV
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 48,
    right: 12,
    zIndex: 100,
  },
});
