import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { formatInviteCodeDisplay } from '../lib/inviteCode';

type InviteCodePanelProps = {
  code: string;
  expiresAt: string;
  onDismiss: () => void;
};

function formatExpiresAt(iso: string): string {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return 'em até 24 horas';
  return new Date(time).toLocaleString('pt-BR');
}

export function InviteCodePanel({ code, expiresAt, onDismiss }: InviteCodePanelProps) {
  const theme = useAppTheme();
  const display = formatInviteCodeDisplay(code);
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    await Clipboard.setStringAsync(display);
    setCopied(true);
  };

  const onShare = async () => {
    await Share.share({
      message: `Código AutoTrack para vincular como mecânico: ${display}`,
    });
  };

  return (
    <Card elevated testID="invite-code-panel">
      <View style={{ gap: theme.spacing[12] }}>
        <Text variant="subtitle">Código gerado</Text>
        <Text variant="body" color="secondary">
          Mostre ou envie este código ao mecânico. Ele é de uso único e vale até{' '}
          {formatExpiresAt(expiresAt)}.
        </Text>
        <Text
          variant="title"
          accessibilityLabel={`Código ${display}`}
          style={{ letterSpacing: 2, textAlign: 'center' }}
        >
          {display}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] }}>
          <Button
            label={copied ? 'Copiado' : 'Copiar'}
            variant="secondary"
            onPress={() => void onCopy()}
          />
          <Button label="Compartilhar" variant="secondary" onPress={() => void onShare()} />
          <Button label="Fechar" onPress={onDismiss} />
        </View>
      </View>
    </Card>
  );
}
