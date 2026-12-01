import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';

import { useSessionStore, type User } from '@/features/auth';
import { ApiError, isAbortError, updateCurrentUser } from '@/services/api';

import {
  describeAvatarSaveStatus,
  isStorageCanceledCode,
  mapAvatarStorageError,
  validateAvatarAsset,
  type AvatarPickedAsset,
} from '../lib/avatar';
import {
  deleteAvatarByUrl,
  startAvatarUpload,
  storageErrorCode,
  type AvatarUploadHandle,
} from '../services/avatarStorage';

export type AvatarPhase = 'idle' | 'uploading' | 'saving' | 'removing';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  // The picker returns the original; resize and JPEG compression happen in avatarStorage.
  quality: 1,
};

const LIBRARY_PERMISSION_MESSAGE =
  'Permita o acesso às fotos nas configurações do aparelho para escolher a foto de perfil.';
const CAMERA_PERMISSION_MESSAGE =
  'Permita o acesso à câmera nas configurações do aparelho para tirar a foto de perfil.';

/**
 * Profile photo flow (ATP-52): pick or take a photo, validate, upload to Storage, save the URL in
 * the API (`PATCH /v1/users/:id` with `avatarUrl`), then update the session cache.
 * Files replaced or left orphaned by a failed save are removed on a best-effort basis.
 */
export function useProfileAvatar(profile: User | null) {
  const [phase, setPhase] = useState<AvatarPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const uploadRef = useRef<AvatarUploadHandle | null>(null);

  const begin = (next: AvatarPhase): boolean => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setPhase(next);
    setProgress(0);
    setError(null);
    return true;
  };

  const finish = () => {
    busyRef.current = false;
    uploadRef.current = null;
    setPhase('idle');
    setProgress(0);
  };

  /** Saves the reference through the API and mirrors it in the session cache. Throws on failure. */
  const saveReference = async (
    uid: string,
    userId: string,
    avatarUrl: string | null
  ): Promise<void> => {
    const updated = await updateCurrentUser(userId, { avatarUrl });
    useSessionStore.getState().applyProfileUpdate(uid, {
      avatarUrl: updated.avatarUrl ?? avatarUrl,
    });
  };

  const replacePhoto = async (asset: AvatarPickedAsset) => {
    if (!profile) return;

    const validation = validateAvatarAsset(asset);
    if (!validation.ok) {
      setError(validation.message);
      return;
    }
    if (!begin('uploading')) return;

    const uid = profile.firebaseUid;
    const userId = profile.id;
    const handle = startAvatarUpload(uid, asset.uri, setProgress);
    uploadRef.current = handle;

    let url: string;
    try {
      url = await handle.promise;
    } catch (uploadError) {
      const code = storageErrorCode(uploadError);
      if (!isStorageCanceledCode(code)) {
        setError(mapAvatarStorageError(code));
      }
      finish();
      return;
    }

    setPhase('saving');
    const previousUrl = useSessionStore.getState().profile?.avatarUrl ?? null;

    try {
      await saveReference(uid, userId, url);
    } catch (saveError) {
      // The file is in Storage but the API does not reference it: remove it so it does not linger.
      void deleteAvatarByUrl(uid, url).catch(() => undefined);
      if (!isAbortError(saveError)) {
        setError(
          describeAvatarSaveStatus(saveError instanceof ApiError ? saveError.status : undefined)
        );
      }
      finish();
      return;
    }

    if (previousUrl && previousUrl !== url) {
      void deleteAvatarByUrl(uid, previousUrl).catch(() => undefined);
    }
    finish();
  };

  const pickFromLibrary = async () => {
    if (!profile || busyRef.current) return;
    setError(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(LIBRARY_PERMISSION_MESSAGE);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (result.canceled || result.assets.length === 0) return;

    await replacePhoto(result.assets[0]);
  };

  const takePhoto = async () => {
    if (!profile || busyRef.current) return;
    setError(null);

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError(CAMERA_PERMISSION_MESSAGE);
      return;
    }

    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (result.canceled || result.assets.length === 0) return;

    await replacePhoto(result.assets[0]);
  };

  const removePhoto = async () => {
    if (!profile || busyRef.current) return;
    const previousUrl = useSessionStore.getState().profile?.avatarUrl ?? null;
    if (!previousUrl) return;
    if (!begin('removing')) return;

    const uid = profile.firebaseUid;
    try {
      await saveReference(uid, profile.id, null);
    } catch (removeError) {
      if (!isAbortError(removeError)) {
        setError(
          describeAvatarSaveStatus(removeError instanceof ApiError ? removeError.status : undefined)
        );
      }
      finish();
      return;
    }

    void deleteAvatarByUrl(uid, previousUrl).catch(() => undefined);
    finish();
  };

  const cancelUpload = () => {
    uploadRef.current?.cancel();
  };

  return {
    phase,
    progress,
    error,
    busy: phase !== 'idle',
    pickFromLibrary,
    takePhoto,
    removePhoto,
    cancelUpload,
    clearError: () => setError(null),
  };
}
