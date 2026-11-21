import { SetMetadata } from '@nestjs/common';

export type RequiredDocumentAccess = 'VIEW' | 'EDIT';
export const DOCUMENT_ACCESS_KEY = 'document_access_level';

export const RequireDocumentAccess = (level: RequiredDocumentAccess) =>
  SetMetadata(DOCUMENT_ACCESS_KEY, level);
