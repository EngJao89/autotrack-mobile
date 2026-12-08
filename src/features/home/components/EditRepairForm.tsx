import { useState } from 'react';
import { View } from 'react-native';

import { Button, Text, TextInput } from '@/components/ui';
import type { Maintenance, UpdateMaintenanceInput } from '@/services/api';
import { useAppTheme } from '@/theme';

import { formatCostCents } from '../lib/detailFormat';
import { parseReaisToCents } from '../lib/money';

type EditRepairFormProps = {
  item: Maintenance;
  submitting: boolean;
  onSubmit: (body: UpdateMaintenanceInput) => Promise<void>;
  onCancel: () => void;
};

/**
 * Update notes / service value / description / workshop on an existing repair (ATP-61).
 * Does not invent cost when left blank — omit the field instead of sending 0.
 */
export function EditRepairForm({ item, submitting, onSubmit, onCancel }: EditRepairFormProps) {
  const theme = useAppTheme();
  const [description, setDescription] = useState(item.description ?? '');
  const [notes, setNotes] = useState(item.notes ?? '');
  const [workshopName, setWorkshopName] = useState(item.workshopName ?? '');
  const [costReais, setCostReais] = useState(
    item.costCents != null ? (item.costCents / 100).toFixed(2).replace('.', ',') : ''
  );
  const [costError, setCostError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setCostError(null);

    const parsedCost = parseReaisToCents(costReais);
    if (!parsedCost.ok) {
      setCostError(parsedCost.error);
      return;
    }

    const body: UpdateMaintenanceInput = {
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
      workshopName: workshopName.trim() || undefined,
    };
    if (parsedCost.cents !== undefined) {
      body.costCents = parsedCost.cents;
    }

    try {
      await onSubmit(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao atualizar o reparo.');
    }
  };

  return (
    <View style={{ gap: theme.spacing[12] }}>
      <Text variant="subtitle">Atualizar serviço</Text>
      <Text variant="caption" color="secondary">
        Valor atual: {formatCostCents(item.costCents)}
      </Text>

      <TextInput
        label="Descrição"
        value={description}
        onChangeText={setDescription}
        disabled={submitting}
      />

      <TextInput
        label="O que foi feito (observações)"
        value={notes}
        onChangeText={setNotes}
        disabled={submitting}
      />

      <TextInput
        label="Oficina (opcional)"
        value={workshopName}
        onChangeText={setWorkshopName}
        disabled={submitting}
      />

      <TextInput
        label="Valor do serviço"
        value={costReais}
        onChangeText={(value) => {
          setCostReais(value);
          if (costError) setCostError(null);
        }}
        keyboardType="decimal-pad"
        helperText="BRL — ex.: 150,00. Vazio = não alterar para “não informado” via omit."
        errorText={costError ?? undefined}
        disabled={submitting}
      />

      {error ? (
        <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <Button
        label="Salvar alterações"
        onPress={() => void submit()}
        loading={submitting}
        disabled={submitting}
      />
      <Button label="Cancelar" variant="secondary" onPress={onCancel} disabled={submitting} />
    </View>
  );
}
