/**
 * Pure rules for the profile photo (ATP-52).
 * No React Native / Firebase imports — unit-testable with `node --test`.
 */

/** Largest picked file accepted before compression (bytes). */
export const AVATAR_MAX_INPUT_BYTES = 15 * 1024 * 1024;

/** Square output side in px. The photo is cropped to 1:1 by the picker and resized here. */
export const AVATAR_OUTPUT_SIZE = 512;

/** JPEG compression level (0–1) for the uploaded file. */
export const AVATAR_JPEG_COMPRESS = 0.8;

export const AVATAR_CONTENT_TYPE = 'image/jpeg';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

export type AvatarPickedAsset = {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
};

export type AvatarValidation = { ok: true } | { ok: false; message: string };

/** Checks a picked asset before any upload. A missing MIME type is accepted; the re-encode fails if it is not an image. */
export function validateAvatarAsset(asset: AvatarPickedAsset): AvatarValidation {
  if (!asset.uri) {
    return { ok: false, message: 'Não foi possível ler a imagem selecionada. Tente outra.' };
  }
  if (asset.mimeType && !ALLOWED_MIME_TYPES.has(asset.mimeType.toLowerCase())) {
    return { ok: false, message: 'Escolha um arquivo de imagem (JPEG, PNG, WebP ou HEIC).' };
  }
  if (asset.fileSize && asset.fileSize > AVATAR_MAX_INPUT_BYTES) {
    return { ok: false, message: 'A imagem é muito grande. Escolha uma com até 15 MB.' };
  }
  return { ok: true };
}

const UID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const NONCE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Storage path for one photo: `users/{uid}/avatars/{nonce}.jpg`.
 * A new nonce per upload avoids overwriting the file the API still references.
 */
export function avatarStoragePath(uid: string, nonce: string): string {
  if (!UID_PATTERN.test(uid)) {
    throw new Error('Identificador de usuário inválido para a foto de perfil.');
  }
  if (!NONCE_PATTERN.test(nonce)) {
    throw new Error('Identificador de arquivo inválido para a foto de perfil.');
  }
  return `users/${uid}/avatars/${nonce}.jpg`;
}

/** `true` when the storage path belongs to this user's avatars (never touch other paths). */
export function isOwnedAvatarPath(fullPath: string, uid: string): boolean {
  if (!UID_PATTERN.test(uid)) return false;
  const prefix = `users/${uid}/avatars/`;
  return fullPath.startsWith(prefix) && !fullPath.slice(prefix.length).includes('/');
}

/** Unique-enough suffix for a new file name (time + random). */
export function newAvatarNonce(now: number = Date.now(), random: number = Math.random()): string {
  return `${now.toString(36)}-${random.toString(36).slice(2, 8)}`;
}

/** Upload progress as a whole percentage, clamped to 0–100. */
export function uploadPercent(bytesTransferred: number, totalBytes: number): number {
  if (!Number.isFinite(totalBytes) || totalBytes <= 0) return 0;
  const percent = Math.round((bytesTransferred / totalBytes) * 100);
  return Math.min(100, Math.max(0, percent));
}

/** Firebase Storage error codes we map to user-facing messages (ATP-52). */
export const STORAGE_CANCELED_CODE = 'storage/canceled';

export function isStorageCanceledCode(code: string | undefined): boolean {
  return code === STORAGE_CANCELED_CODE;
}

/** Portuguese message for a Storage failure. Never exposes raw SDK text. */
export function mapAvatarStorageError(code: string | undefined): string {
  switch (code) {
    case 'storage/unauthorized':
      return 'Você não tem permissão para enviar a foto. Entre novamente e tente de novo.';
    case 'storage/quota-exceeded':
      return 'Não há espaço disponível para a foto agora. Tente novamente mais tarde.';
    case 'storage/retry-limit-exceeded':
    case 'storage/unknown':
      return 'Falha de conexão ao enviar a foto. Verifique sua internet e tente novamente.';
    case 'storage/invalid-argument':
      return 'Não foi possível preparar a imagem. Escolha outra foto.';
    default:
      return 'Não foi possível enviar a foto. Tente novamente.';
  }
}

/** Message when the photo was uploaded but the profile reference could not be saved. */
export function describeAvatarSaveStatus(status: number | undefined): string {
  switch (status) {
    case 401:
      return 'Sua sessão expirou. Entre novamente para salvar a foto.';
    case 403:
      return 'Você não tem permissão para alterar este perfil.';
    case 404:
      return 'Perfil não encontrado. Atualize o perfil e tente novamente.';
    default:
      return 'Não foi possível salvar a foto no seu perfil. Tente novamente.';
  }
}
