import type { JwtPayload } from '../../app/auth/interfaces/auth-types';
import type { DocumentAccess } from './document-access.interface';

export interface RequestWithDocumentAccess {
  user: JwtPayload;
  documentAccess?: DocumentAccess;
}
