import { View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import type { User } from '@/features/auth';
import { useAppTheme } from '@/theme';

import {
  displayOrFallback,
  documentLabel,
  formatDocument,
  formatPhone,
  maskSensitive,
  PROFILE_FALLBACK,
} from '../lib/format';
import { ProfileFieldRow } from './ProfileFieldRow';

type PersonalDataSectionProps = {
  profile: User;
  revealSensitive: boolean;
  onToggleReveal: () => void;
};

/**
 * Owner personal data block (ATP-50 / ATP-59): phone, document, CNH + role indicator.
 * Sensitive fields stay masked by default.
 */
export function PersonalDataSection({
  profile,
  revealSensitive,
  onToggleReveal,
}: PersonalDataSectionProps) {
  const theme = useAppTheme();
  const formattedDocument = formatDocument(profile.document);
  const maskedDocument = maskSensitive(formattedDocument);
  const maskedCnh = maskSensitive(profile.cnh);

  return (
    <Card elevated testID="personal-data-section">
      <View style={{ gap: theme.spacing[16] }}>
        <Text variant="subtitle">Dados pessoais</Text>

        <ProfileFieldRow
          label="Papel"
          value={profile.isMechanic ? 'Mecânico' : 'Proprietário'}
          testID="field-role"
        />

        <ProfileFieldRow
          label="Telefone"
          value={displayOrFallback(formatPhone(profile.phone))}
          testID="field-phone"
        />

        <ProfileFieldRow
          label={documentLabel(profile.documentType)}
          value={
            revealSensitive
              ? displayOrFallback(formattedDocument)
              : (maskedDocument ?? PROFILE_FALLBACK)
          }
          testID="field-document"
        />

        <ProfileFieldRow
          label="CNH"
          value={revealSensitive ? displayOrFallback(profile.cnh) : (maskedCnh ?? PROFILE_FALLBACK)}
          testID="field-cnh"
        />

        {maskedDocument || maskedCnh ? (
          <Button
            label={revealSensitive ? 'Ocultar documento e CNH' : 'Mostrar documento e CNH'}
            variant="ghost"
            onPress={onToggleReveal}
            accessibilityLabel={
              revealSensitive ? 'Ocultar documento e CNH' : 'Mostrar documento e CNH'
            }
          />
        ) : null}
      </View>
    </Card>
  );
}
