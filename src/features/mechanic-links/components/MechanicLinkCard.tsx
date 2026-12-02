import { View } from 'react-native';

import { Badge, Button, Card, Text } from '@/components/ui';
import type { MechanicLink } from '@/services/api';
import { useAppTheme } from '@/theme';

import {
  formatGrantedVehiclesSummary,
  mechanicLinkPartnerName,
  mechanicLinkStatusLabel,
  mechanicLinkStatusTone,
} from '../lib/status';

type MechanicLinkCardProps = {
  link: MechanicLink;
  onOpen: (link: MechanicLink) => void;
};

export function MechanicLinkCard({ link, onOpen }: MechanicLinkCardProps) {
  const theme = useAppTheme();
  const partner = mechanicLinkPartnerName(link);

  return (
    <Card elevated testID={`mechanic-link-card-${link.id}`}>
      <View style={{ gap: theme.spacing[8] }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: theme.spacing[8],
            alignItems: 'flex-start',
          }}
        >
          <Text variant="subtitle" style={{ flex: 1 }}>
            {partner}
          </Text>
          <Badge
            label={mechanicLinkStatusLabel(link.status)}
            tone={mechanicLinkStatusTone(link.status)}
          />
        </View>

        <Text variant="caption" color="secondary">
          {formatGrantedVehiclesSummary(link)}
        </Text>

        {link.status === 'PENDING' && link.myRole === 'OWNER' ? (
          <Text variant="caption" color="brand">
            Aguardando sua aprovação e a escolha dos veículos.
          </Text>
        ) : null}

        {link.status === 'PENDING' && link.myRole === 'MECHANIC' ? (
          <Text variant="caption" color="secondary">
            Aguardando o proprietário aprovar o vínculo.
          </Text>
        ) : null}

        <Button
          label="Ver detalhes"
          variant="secondary"
          onPress={() => onOpen(link)}
          accessibilityLabel={`Ver vínculo com ${partner}`}
        />
      </View>
    </Card>
  );
}
