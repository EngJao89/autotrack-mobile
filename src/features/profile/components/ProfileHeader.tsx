import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Button, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { avatarSource, displayOrFallback } from '../lib/format';

export type ProfileHeaderProps = {
  name: string | null;
  email: string;
  /** Profile photo URL (ATP-52). Absent or `null` shows the initials avatar. */
  avatarUrl?: string | null;
  /** Opens the photo options. When omitted the avatar is not interactive. */
  onAvatarPress?: () => void;
  /** Disables the avatar action (e.g. mock profile). */
  avatarDisabled?: boolean;
  /** Status shown under the avatar while the photo flow runs (e.g. "Enviando foto… 40%"). */
  avatarStatus?: string | null;
  /** Shows a spinner over the avatar while the photo flow runs. */
  avatarBusy?: boolean;
  /** Shows a cancel action while uploading. */
  onCancelAvatarUpload?: () => void;
  /** Shows "Remover foto" when the user has a photo. */
  onRemoveAvatar?: () => void;
  avatarError?: string | null;
};

/** Identity header: avatar (photo or initials), name, e-mail and the photo status (ATP-52). */
export function ProfileHeader({
  name,
  email,
  avatarUrl,
  onAvatarPress,
  avatarDisabled = false,
  avatarStatus,
  avatarBusy = false,
  onCancelAvatarUpload,
  onRemoveAvatar,
  avatarError,
}: ProfileHeaderProps) {
  const theme = useAppTheme();
  const interactive = Boolean(onAvatarPress) && !avatarDisabled && !avatarBusy;

  return (
    <View style={{ alignItems: 'center', gap: theme.spacing[12] }}>
      <Pressable
        onPress={interactive ? onAvatarPress : undefined}
        disabled={!interactive}
        accessibilityRole={onAvatarPress ? 'button' : undefined}
        accessibilityLabel="Alterar foto de perfil"
        accessibilityState={{ disabled: !interactive, busy: avatarBusy }}
        testID="profile-avatar-button"
        style={({ pressed }) => [
          styles.avatarPressable,
          pressed && interactive ? styles.pressed : null,
        ]}
      >
        <Avatar
          name={avatarSource(name, email)}
          imageUri={avatarUrl ?? undefined}
          size="lg"
          testID="profile-avatar"
        />
        {avatarBusy ? (
          <View style={[styles.overlay, { borderRadius: theme.radii.full }]}>
            <ActivityIndicator color={theme.colors.background.surface} />
          </View>
        ) : null}
      </Pressable>

      {avatarStatus ? (
        <Text
          variant="caption"
          color="secondary"
          accessibilityLiveRegion="polite"
          testID="profile-avatar-status"
        >
          {avatarStatus}
        </Text>
      ) : null}

      {onCancelAvatarUpload && avatarBusy ? (
        <Button
          label="Cancelar envio"
          variant="ghost"
          onPress={onCancelAvatarUpload}
          testID="profile-avatar-cancel"
        />
      ) : null}

      {onRemoveAvatar && !avatarBusy ? (
        <Button
          label="Remover foto"
          variant="ghost"
          onPress={onRemoveAvatar}
          testID="profile-avatar-remove"
        />
      ) : null}

      {avatarError ? (
        <Text
          variant="caption"
          color="error"
          accessibilityLiveRegion="polite"
          testID="profile-avatar-error"
        >
          {avatarError}
        </Text>
      ) : null}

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

const styles = StyleSheet.create({
  avatarPressable: {
    borderRadius: 999,
  },
  pressed: {
    opacity: 0.7,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
});
