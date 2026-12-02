import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button, Card, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { useAuth } from '../AuthProvider';
import { AuthScreenShell } from '../components/AuthScreenShell';
import type { AppRole } from '../lib/appRole';

const ROLE_OPTIONS: {
  role: AppRole;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    role: 'owner',
    title: 'Proprietário',
    description:
      'Cadastre seus veículos, acompanhe manutenções e compartilhe acesso com a oficina quando quiser.',
    icon: 'car-sport-outline',
  },
  {
    role: 'mechanic',
    title: 'Mecânico',
    description:
      'Atenda veículos de clientes com vínculo ativo, registre serviços e orçamentos sob autorização do proprietário.',
    icon: 'construct-outline',
  },
];

export function ChooseRoleScreen() {
  const theme = useAppTheme();
  const { confirmAppRole, signOut } = useAuth();
  const [selected, setSelected] = useState<AppRole | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onConfirm = async () => {
    if (!selected || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await confirmAppRole(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o papel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      title="Como você vai usar o AutoTrack?"
      subtitle="Escolha um papel para personalizar a navegação. Você confirma uma vez neste cadastro."
      testID="choose-role-screen"
      footer={
        <Text variant="bodySmall" color="secondary">
          Entrou na conta errada?{' '}
          <Text
            variant="bodySmall"
            color="brand"
            weight="semibold"
            onPress={() => void signOut()}
            accessibilityRole="button"
          >
            Sair
          </Text>
        </Text>
      }
    >
      <View style={{ gap: theme.spacing[12] }}>
        {ROLE_OPTIONS.map((option) => {
          const isSelected = selected === option.role;
          return (
            <Pressable
              key={option.role}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${option.title}. ${option.description}`}
              disabled={submitting}
              onPress={() => setSelected(option.role)}
              style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
            >
              <Card
                elevated={isSelected}
                style={{
                  borderWidth: isSelected ? 2 : undefined,
                  borderColor: isSelected ? theme.colors.brand.primary : undefined,
                }}
              >
                <View
                  style={{ flexDirection: 'row', gap: theme.spacing[12], alignItems: 'flex-start' }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: theme.radii.md,
                      backgroundColor: isSelected
                        ? theme.colors.brand.primary
                        : theme.colors.background.canvas,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons
                      name={option.icon}
                      size={22}
                      color={isSelected ? theme.colors.text.inverse : theme.colors.text.primary}
                    />
                  </View>
                  <View style={{ flex: 1, gap: theme.spacing[4] }}>
                    <Text variant="body" weight="semibold">
                      {option.title}
                    </Text>
                    <Text variant="bodySmall" color="secondary">
                      {option.description}
                    </Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <Text variant="bodySmall" color="error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <Button
        label="Confirmar papel"
        onPress={() => void onConfirm()}
        loading={submitting}
        disabled={!selected || submitting}
      />
    </AuthScreenShell>
  );
}
