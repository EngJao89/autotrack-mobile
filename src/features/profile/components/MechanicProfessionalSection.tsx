import { View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import type { MechanicProfile } from '@/services/api';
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

type MechanicProfessionalSectionProps = {
  profile: MechanicProfile;
  revealSensitive: boolean;
  onToggleReveal: () => void;
};

function formatSpecialties(specialties: string[]): string {
  if (!specialties.length) return PROFILE_FALLBACK;
  return specialties.join(', ');
}

/**
 * Mechanic professional data block (ATP-59): oficina, contact, location, specialties.
 * Document is masked by default (LGPD); other fields show as provided — never invents values.
 */
export function MechanicProfessionalSection({
  profile,
  revealSensitive,
  onToggleReveal,
}: MechanicProfessionalSectionProps) {
  const theme = useAppTheme();
  const formattedDocument = formatDocument(profile.document);
  const maskedDocument = maskSensitive(formattedDocument);
  const location = [profile.city, profile.serviceAddress]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' · ');

  return (
    <Card elevated testID="mechanic-professional-section">
      <View style={{ gap: theme.spacing[16] }}>
        <Text variant="subtitle">Dados profissionais</Text>

        <ProfileFieldRow label="Papel" value="Mecânico" testID="field-role" />

        <ProfileFieldRow
          label="Nome profissional / oficina"
          value={displayOrFallback(profile.displayName)}
          testID="field-display-name"
        />

        <ProfileFieldRow
          label="Telefone de contato"
          value={displayOrFallback(formatPhone(profile.phone))}
          testID="field-mechanic-phone"
        />

        <ProfileFieldRow
          label={documentLabel(profile.documentType)}
          value={
            revealSensitive
              ? displayOrFallback(formattedDocument)
              : (maskedDocument ?? PROFILE_FALLBACK)
          }
          testID="field-mechanic-document"
        />

        <ProfileFieldRow
          label="Local de atendimento"
          value={displayOrFallback(location || null)}
          testID="field-service-location"
        />

        <ProfileFieldRow
          label="Especialidades"
          value={formatSpecialties(profile.specialties)}
          testID="field-specialties"
        />

        <ProfileFieldRow
          label="Descrição"
          value={displayOrFallback(profile.description)}
          testID="field-description"
        />

        {maskedDocument ? (
          <Button
            label={revealSensitive ? 'Ocultar documento' : 'Mostrar documento'}
            variant="ghost"
            onPress={onToggleReveal}
            accessibilityLabel={revealSensitive ? 'Ocultar documento' : 'Mostrar documento'}
          />
        ) : null}
      </View>
    </Card>
  );
}
