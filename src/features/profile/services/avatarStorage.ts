import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';

import { getFirebaseApp } from '@/services/firebase';

import {
  AVATAR_CONTENT_TYPE,
  AVATAR_JPEG_COMPRESS,
  AVATAR_OUTPUT_SIZE,
  avatarStoragePath,
  isOwnedAvatarPath,
  newAvatarNonce,
  uploadPercent,
} from '../lib/avatar';

/**
 * Firebase Storage adapter for the profile photo (ATP-52).
 * Binary files live in Storage; the public download URL is then saved in the API profile
 * (`PATCH /v1/users/:id`, field `avatarUrl`). Business data never goes into Storage.
 */

export type AvatarUploadHandle = {
  /** Resolves with the download URL once the file is in Storage. */
  promise: Promise<string>;
  /** Stops an in-flight upload; the promise then rejects with code `storage/canceled`. */
  cancel: () => void;
};

export class AvatarStorageError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AvatarStorageError';
    this.code = code;
  }
}

/** Reads the Firebase/own error code, if any. */
export function storageErrorCode(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

/** Resizes to a square JPEG in the cache directory. Runs off the JS thread via the native module. */
async function prepareAvatarJpeg(sourceUri: string): Promise<string> {
  const rendered = await ImageManipulator.manipulate(sourceUri)
    .resize({ width: AVATAR_OUTPUT_SIZE, height: AVATAR_OUTPUT_SIZE })
    .renderAsync();
  const saved = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: AVATAR_JPEG_COMPRESS,
  });
  return saved.uri;
}

async function uriToBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  return response.blob();
}

/**
 * Prepares the picked image and uploads it to `users/{uid}/avatars/{nonce}.jpg`.
 * Progress is reported as 0–100. Unique file names mean the previous photo is never overwritten.
 */
export function startAvatarUpload(
  uid: string,
  sourceUri: string,
  onProgress?: (percent: number) => void
): AvatarUploadHandle {
  let cancelRequested = false;
  let task: UploadTask | null = null;

  const cancel = () => {
    cancelRequested = true;
    task?.cancel();
  };

  const promise = (async () => {
    const jpegUri = await prepareAvatarJpeg(sourceUri);
    if (cancelRequested) {
      throw new AvatarStorageError('storage/canceled', 'Envio cancelado.');
    }

    const blob = await uriToBlob(jpegUri);
    const storage = getStorage(getFirebaseApp());
    const fileRef = ref(storage, avatarStoragePath(uid, newAvatarNonce()));

    const uploadTask = uploadBytesResumable(fileRef, blob, {
      contentType: AVATAR_CONTENT_TYPE,
      cacheControl: 'private, max-age=3600',
    });
    task = uploadTask;

    await new Promise<void>((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          onProgress?.(uploadPercent(snapshot.bytesTransferred, snapshot.totalBytes));
        },
        (error) => reject(error),
        () => resolve()
      );
    });

    return getDownloadURL(fileRef);
  })();

  return { promise, cancel };
}

/**
 * Deletes a previously stored avatar by its download URL.
 * Only paths under `users/{uid}/avatars/` are touched; anything else is ignored.
 * A missing object counts as already deleted.
 */
export async function deleteAvatarByUrl(uid: string, downloadUrl: string): Promise<void> {
  const storage = getStorage(getFirebaseApp());

  let fileRef;
  try {
    fileRef = ref(storage, downloadUrl);
  } catch {
    // Not a Storage URL of this project: nothing to delete here.
    return;
  }

  const projectBucket = getFirebaseApp().options.storageBucket;
  if (!projectBucket || fileRef.bucket !== projectBucket) {
    return;
  }
  if (!isOwnedAvatarPath(fileRef.fullPath, uid)) {
    return;
  }

  try {
    await deleteObject(fileRef);
  } catch (error) {
    if (storageErrorCode(error) === 'storage/object-not-found') {
      return;
    }
    throw error;
  }
}
