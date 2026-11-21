import { InjectionToken } from '@nestjs/common';
import type { JwtPayload } from '../../app/auth/interfaces/auth-types';
import type { DocumentAccess } from './document-access.interface';

export const DOCUMENT_ACCESS_RESOLVER =
  'DOCUMENT_ACCESS_RESOLVER' as InjectionToken;

export interface IDocumentAccessResolver {
  resolve(user: JwtPayload): Promise<DocumentAccess>;
}
