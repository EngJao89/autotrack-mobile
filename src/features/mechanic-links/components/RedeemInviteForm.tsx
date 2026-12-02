import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Text, TextInput } from '@/components/ui';
import { useAppTheme } from '@/theme';

import {
  formatInviteCodeDisplay,
  isValidInviteCodeInput,
  normalizeInviteCode,
} from '../lib/inviteCode';

type RedeemInviteFormProps = {
  submitting?: boolean;
  error?: string | null;
  onSubmit: (inviteCode: string) => void;
};

export function RedeemInviteForm({ submitting, error, onSubmit }: RedeemInviteFormProps) {
  const theme = useAppTheme();
  const [code, setCode] = useState('');
  const valid = isValidInviteCodeInput(code);

  return (
    <Card elevated testID="redeem-invite-form">
      <View style={{ gap: theme.spacing[12] }}>
        <Text variant="subtitle">Usar código de convite</Text>
        <Text variant="body" color="secondary">
          Digite o código que o proprietário gerou. O vínculo só fica ativo depois da aprovação
          dele.
        </Text>
        <TextInput
          label="Código"
          value={code}
          onChangeText={(value) => setCode(formatInviteCodeDisplay(value))}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="ABCDE-FGHJK"
          disabled={submitting}
          testID="redeem-invite-input"
        />
        {error ? (
          <Text variant="caption" color="error" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button
          label="Solicitar vínculo"
          onPress={() => onSubmit(normalizeInviteCode(code))}
          disabled={!valid || submitting}
          loading={submitting}
          testID="redeem-invite-submit"
        />
      </View>
    </Card>
  );
}
