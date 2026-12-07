import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { Button, Card, Text, TextInput } from '@/components/ui';
import {
  ApiError,
  createMechanicProfile,
  isAbortError,
  updateMyMechanicProfile,
  type MechanicProfile,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import { maskBrPhoneInput, maskCpfCnpjInput } from '../lib/brDocuments';
import {
  buildCreateMechanicProfileBody,
  buildMechanicProfilePatch,
  isMechanicEditDirty,
  MECHANIC_PROFILE_LIMITS,
  mechanicFieldErrorsFromApi,
  parseEditMechanicProfileFields,
  toEditMechanicFields,
  type CurrentMechanicProfileValues,
  type EditMechanicProfileField,
  type EditMechanicProfileFieldErrors,
  type EditMechanicProfileFields,
} from '../lib/editMechanicProfile';
import { useMechanicProfileStore } from '../store/mechanicProfileStore';

type EditMechanicProfileFormProps = {
  identityKey: string;
  /** `null` when creating (incomplete profile). */
  existing: MechanicProfile | null;
};

type SaveFailure = {
  message: string;
  fieldErrors: EditMechanicProfileFieldErrors;
};

function toCurrentValues(profile: MechanicProfile): CurrentMechanicProfileValues {
  return {
    displayName: profile.displayName,
    phone: profile.phone,
    document: profile.document,
    documentType: profile.documentType,
    city: profile.city,
    serviceAddress: profile.serviceAddress,
    specialties: profile.specialties ?? [],
    description: profile.description,
  };
}

function describeSaveError(error: unknown): SaveFailure {
  if (!(error instanceof ApiError)) {
    return {
      message: error instanceof Error ? error.message : 'Não foi possível salvar. Tente novamente.',
      fieldErrors: {},
    };
  }

  const fieldErrors = mechanicFieldErrorsFromApi(error.fieldErrors);
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  switch (error.status) {
    case 401:
      return {
        message: 'Sua sessão expirou. Suas alterações continuam aqui. Entre novamente para salvar.',
        fieldErrors,
      };
    case 403:
      return {
        message: 'Apenas contas de mecânico podem alterar o perfil profissional.',
        fieldErrors,
      };
    case 404:
      return {
        message: 'Perfil profissional não encontrado. Atualize e tente criar novamente.',
        fieldErrors,
      };
    case 409:
      return {
        message: hasFieldErrors
          ? 'Revise os campos destacados.'
          : 'Já existe um perfil profissional ou o documento informado está em uso.',
        fieldErrors,
      };
    default:
      return {
        message: hasFieldErrors ? 'Revise os campos destacados.' : error.message,
        fieldErrors,
      };
  }
}

/**
 * Create/edit form for the mechanic professional profile (ATP-59).
 * Create → `POST /v1/mechanic-profiles`; update → `PATCH /v1/mechanic-profiles/me`.
 * Personal User fields (CNH, etc.) are never shown or sent.
 */
export function EditMechanicProfileForm({ identityKey, existing }: EditMechanicProfileFormProps) {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const isCreate = !existing;

  const [initial] = useState<EditMechanicProfileFields>(() =>
    toEditMechanicFields(existing ? toCurrentValues(existing) : null)
  );
  const [fields, setFields] = useState<EditMechanicProfileFields>(initial);
  const [fieldErrors, setFieldErrors] = useState<EditMechanicProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dirty = isMechanicEditDirty(initial, fields);
  const dirtyRef = useRef(dirty);
  const inFlightRef = useRef(false);
  const leavingRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    return navigation.addListener('beforeRemove', (event) => {
      if (Platform.OS === 'web' || !dirtyRef.current || leavingRef.current) {
        return;
      }
      event.preventDefault();
      Alert.alert(
        'Descartar alterações?',
        'As alterações feitas neste formulário ainda não foram salvas.',
        [
          { text: 'Continuar editando', style: 'cancel' },
          {
            text: 'Descartar',
            style: 'destructive',
            onPress: () => {
              leavingRef.current = true;
              navigation.dispatch(event.data.action);
            },
          },
        ]
      );
    });
  }, [navigation]);

  const setField = (key: EditMechanicProfileField, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const leave = () => {
    leavingRef.current = true;
    router.back();
  };

  const onSave = async () => {
    if (inFlightRef.current) return;

    setFormError(null);
    const parsed = parseEditMechanicProfileFields(fields);
    if (!parsed.ok) {
      setFieldErrors(parsed.errors);
      return;
    }
    setFieldErrors({});

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      let saved: MechanicProfile;
      if (isCreate) {
        saved = await createMechanicProfile(buildCreateMechanicProfileBody(parsed.values));
      } else {
        const patch = buildMechanicProfilePatch(toCurrentValues(existing), parsed.values);
        if (Object.keys(patch).length === 0) {
          leave();
          return;
        }
        saved = await updateMyMechanicProfile(patch);
      }
      useMechanicProfileStore.getState().setProfile(identityKey, saved);
      leave();
    } catch (error) {
      if (isAbortError(error)) return;
      const failure = describeSaveError(error);
      setFormError(failure.message);
      setFieldErrors(failure.fieldErrors);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={{ gap: theme.spacing[16] }}>
      <View style={{ gap: theme.spacing[4] }}>
        <Text variant="title">
          {isCreate ? 'Completar perfil profissional' : 'Editar perfil profissional'}
        </Text>
        <Text variant="body" color="secondary">
          {isCreate
            ? 'Informe os dados da sua oficina ou atuação. Campos vazios ficam como não informados.'
            : 'Altere só o que precisa. Campos vazios removem o valor salvo.'}
        </Text>
      </View>

      <Card elevated>
        <View style={{ gap: theme.spacing[12] }}>
          <TextInput
            label="Nome profissional / oficina"
            value={fields.displayName}
            onChangeText={(value) => setField('displayName', value)}
            autoCapitalize="words"
            maxLength={MECHANIC_PROFILE_LIMITS.DISPLAY_NAME_MAX}
            errorText={fieldErrors.displayName}
            disabled={submitting}
            required
            testID="edit-mechanic-display-name"
          />

          <TextInput
            label="Telefone de contato"
            value={fields.phone}
            onChangeText={(value) => setField('phone', maskBrPhoneInput(value))}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            maxLength={15}
            helperText="Com DDD. Ex.: (11) 99999-9999"
            errorText={fieldErrors.phone}
            disabled={submitting}
            testID="edit-mechanic-phone"
          />

          <TextInput
            label="CPF ou CNPJ profissional"
            value={fields.document}
            onChangeText={(value) => setField('document', maskCpfCnpjInput(value))}
            keyboardType="number-pad"
            maxLength={18}
            helperText="Somente números. Deixe vazio para remover."
            errorText={fieldErrors.document}
            disabled={submitting}
            testID="edit-mechanic-document"
          />

          <TextInput
            label="Cidade"
            value={fields.city}
            onChangeText={(value) => setField('city', value)}
            autoCapitalize="words"
            maxLength={MECHANIC_PROFILE_LIMITS.CITY_MAX}
            errorText={fieldErrors.city}
            disabled={submitting}
            testID="edit-mechanic-city"
          />

          <TextInput
            label="Endereço de atendimento"
            value={fields.serviceAddress}
            onChangeText={(value) => setField('serviceAddress', value)}
            autoCapitalize="sentences"
            maxLength={MECHANIC_PROFILE_LIMITS.SERVICE_ADDRESS_MAX}
            helperText="Rua, número ou referência do local de atendimento."
            errorText={fieldErrors.serviceAddress}
            disabled={submitting}
            testID="edit-mechanic-service-address"
          />

          <TextInput
            label="Especialidades"
            value={fields.specialties}
            onChangeText={(value) => setField('specialties', value)}
            autoCapitalize="sentences"
            helperText={`Separe por vírgula. Até ${MECHANIC_PROFILE_LIMITS.SPECIALTIES_MAX} itens.`}
            errorText={fieldErrors.specialties}
            disabled={submitting}
            testID="edit-mechanic-specialties"
          />

          <TextInput
            label="Descrição"
            value={fields.description}
            onChangeText={(value) =>
              setField('description', value.slice(0, MECHANIC_PROFILE_LIMITS.DESCRIPTION_MAX))
            }
            autoCapitalize="sentences"
            multiline
            maxLength={MECHANIC_PROFILE_LIMITS.DESCRIPTION_MAX}
            helperText={`Até ${MECHANIC_PROFILE_LIMITS.DESCRIPTION_MAX} caracteres.`}
            errorText={fieldErrors.description}
            disabled={submitting}
            testID="edit-mechanic-description"
          />

          {formError ? (
            <Text variant="body" color="error" accessibilityLiveRegion="polite">
              {formError}
            </Text>
          ) : null}

          <Button
            label={isCreate ? 'Salvar perfil profissional' : 'Salvar alterações'}
            onPress={() => void onSave()}
            loading={submitting}
            disabled={(!dirty && !isCreate) || submitting}
            testID="edit-mechanic-save"
          />
          <Button
            label="Cancelar"
            variant="secondary"
            onPress={() => router.back()}
            disabled={submitting}
            testID="edit-mechanic-cancel"
          />
        </View>
      </Card>
    </View>
  );
}
