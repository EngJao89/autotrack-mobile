import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { Button, Card, Text, TextInput } from '@/components/ui';
import { useSessionStore, type User } from '@/features/auth';
import { ApiError, isAbortError, updateCurrentUser } from '@/services/api';
import { useAppTheme } from '@/theme';

import { digitsOnly, maskBrPhoneInput, maskCpfCnpjInput } from '../lib/brDocuments';
import {
  buildProfilePatch,
  fieldErrorsFromApi,
  isEditDirty,
  parseEditProfileFields,
  toEditFields,
  type EditProfileField,
  type EditProfileFieldErrors,
  type EditProfileFields,
} from '../lib/editProfile';

type EditProfileFormProps = {
  profile: User;
};

type SaveFailure = {
  message: string;
  fieldErrors: EditProfileFieldErrors;
};

function describeSaveError(error: unknown): SaveFailure {
  if (!(error instanceof ApiError)) {
    return {
      message: error instanceof Error ? error.message : 'Não foi possível salvar. Tente novamente.',
      fieldErrors: {},
    };
  }

  const fieldErrors = fieldErrorsFromApi(error.fieldErrors);
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  switch (error.status) {
    case 401:
      // The client already tried one token refresh. The form keeps the typed values.
      return {
        message: 'Sua sessão expirou. Suas alterações continuam aqui. Entre novamente para salvar.',
        fieldErrors,
      };
    case 403:
      return { message: 'Você não tem permissão para alterar este perfil.', fieldErrors };
    case 404:
      return {
        message: 'Perfil não encontrado. Atualize o perfil e tente novamente.',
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
 * Edit form for the authenticated user's profile (ATP-51).
 * Sends only the changed fields with `PATCH /v1/users/:id`, keeps the typed values on failure,
 * blocks duplicate submits, and asks before leaving with unsaved changes.
 */
export function EditProfileForm({ profile }: EditProfileFormProps) {
  const theme = useAppTheme();
  const navigation = useNavigation();

  const [initial] = useState<EditProfileFields>(() => toEditFields(profile));
  const [fields, setFields] = useState<EditProfileFields>(initial);
  const [fieldErrors, setFieldErrors] = useState<EditProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dirty = isEditDirty(initial, fields);
  const dirtyRef = useRef(dirty);
  const inFlightRef = useRef(false);
  const leavingRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  // Unsaved-changes guard for the back button and gestures (Stack `beforeRemove`).
  useEffect(() => {
    return navigation.addListener('beforeRemove', (event) => {
      // Web has no native Alert; skip the guard there instead of trapping the user.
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

  const setField = (key: EditProfileField, value: string) => {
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
    const parsed = parseEditProfileFields(fields);
    if (!parsed.ok) {
      setFieldErrors(parsed.errors);
      return;
    }
    setFieldErrors({});

    const patch = buildProfilePatch(profile, parsed.values);
    if (Object.keys(patch).length === 0) {
      leave();
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const updated = await updateCurrentUser(profile.id, patch);
      // Refresh the cached profile in place: no full session reload.
      useSessionStore.getState().applyProfileUpdate(profile.firebaseUid, {
        name: updated.name,
        phone: updated.phone,
        document: updated.document,
        documentType: updated.documentType,
        cnh: updated.cnh,
        updatedAt: updated.updatedAt,
      });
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
        <Text variant="title">Editar perfil</Text>
        <Text variant="body" color="secondary">
          Altere só o que precisa. O e-mail não pode ser alterado aqui.
        </Text>
      </View>

      <Card elevated>
        <View style={{ gap: theme.spacing[12] }}>
          <TextInput
            label="Nome"
            value={fields.name}
            onChangeText={(value) => setField('name', value)}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            errorText={fieldErrors.name}
            disabled={submitting}
            required
            testID="edit-profile-name"
          />

          <TextInput
            label="Telefone"
            value={fields.phone}
            onChangeText={(value) => setField('phone', maskBrPhoneInput(value))}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            maxLength={15}
            helperText="Com DDD. Ex.: (11) 99999-9999"
            errorText={fieldErrors.phone}
            disabled={submitting}
            testID="edit-profile-phone"
          />

          <TextInput
            label="CPF ou CNPJ"
            value={fields.document}
            onChangeText={(value) => setField('document', maskCpfCnpjInput(value))}
            keyboardType="number-pad"
            maxLength={18}
            helperText="Somente números. A máscara é aplicada ao digitar. Deixe vazio para remover."
            errorText={fieldErrors.document}
            disabled={submitting}
            testID="edit-profile-document"
          />

          <TextInput
            label="CNH"
            value={fields.cnh}
            onChangeText={(value) => setField('cnh', digitsOnly(value).slice(0, 11))}
            keyboardType="number-pad"
            maxLength={11}
            helperText="11 dígitos. Deixe vazio para remover."
            errorText={fieldErrors.cnh}
            disabled={submitting}
            testID="edit-profile-cnh"
          />

          {formError ? (
            <Text variant="body" color="error" accessibilityLiveRegion="polite">
              {formError}
            </Text>
          ) : null}

          <Button
            label="Salvar alterações"
            onPress={() => void onSave()}
            loading={submitting}
            disabled={!dirty || submitting}
            testID="edit-profile-save"
          />
          <Button
            label="Cancelar"
            variant="secondary"
            onPress={() => router.back()}
            disabled={submitting}
            testID="edit-profile-cancel"
          />
        </View>
      </Card>
    </View>
  );
}
