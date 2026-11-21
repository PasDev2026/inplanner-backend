import { extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { PrivacyLevel } from '../../../common/enums/privacy-level.enum';

export const ALLOWED_DOCUMENT_TYPES: Record<string, string[]> = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
  '.txt': ['text/plain'],
  '.csv': ['text/csv', 'application/csv', 'application/vnd.ms-excel'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
};

export const PREVIEWABLE_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const PRIVACY_LABELS: Record<PrivacyLevel, string> = {
  [PrivacyLevel.PUBLICO]: 'Público',
  [PrivacyLevel.SOLO_AREA]: 'Solo mi área',
  [PrivacyLevel.SOLO_SEDE]: 'Solo mi sede',
  [PrivacyLevel.SOLO_MENCIONADOS]: 'Solo mencionados',
  [PrivacyLevel.PRIVADO]: 'Privado',
};

export function getFileExtension(fileName: string): string {
  return extname(fileName).toLowerCase();
}

export function isAllowedDocumentFile(
  fileName: string,
  mimeType: string,
): boolean {
  const extension = getFileExtension(fileName);
  const allowedMimes = ALLOWED_DOCUMENT_TYPES[extension];
  return Boolean(allowedMimes?.includes(mimeType));
}

export function isPreviewableMime(mimeType: string): boolean {
  return PREVIEWABLE_MIME_TYPES.has(mimeType);
}

export function normalizeFileName(fileName: string): string {
  return fileName
    .replace(/\p{Cc}/gu, ' ')
    .replace(/[\\/]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 255);
}

export function validateFolderName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new Error('El nombre de la carpeta es requerido');
  }

  if (normalized.length > 150) {
    throw new Error(
      'El nombre de la carpeta no debe exceder los 150 caracteres',
    );
  }

  if (/[\\/]/.test(normalized) || normalized.includes('..')) {
    throw new Error(
      'El nombre de la carpeta contiene caracteres no permitidos',
    );
  }

  if (/\p{Cc}/u.test(normalized)) {
    throw new Error('El nombre de la carpeta contiene caracteres de control');
  }

  return normalized;
}

export function buildStorageKey(extension: string): string {
  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `inplanner/documents/${year}/${month}/${randomUUID()}${extension}`;
}

export function buildContentDisposition(
  mode: 'preview' | 'download',
  fileName: string,
): string {
  const asciiFallback = fileName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '_')
    .replace(/["\\]/g, '_');

  const encoded = encodeURIComponent(fileName);
  const disposition = mode === 'download' ? 'attachment' : 'inline';

  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export function getUserDisplayName(user: {
  nombres?: string;
  name?: string;
  apellido_paterno?: string;
}): string {
  return [user.nombres ?? user.name ?? '', user.apellido_paterno ?? '']
    .filter(Boolean)
    .join(' ')
    .trim();
}
