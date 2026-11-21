import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../common/helpers/user-auth.helper';
import type {
  DocumentAccess,
  DocumentAccessLevel,
} from '../../common/interfaces/document-access.interface';
import type { IDocumentAccessResolver } from '../../common/interfaces/document-access-resolver.interface';
import {
  DOCUMENT_PERMISSION_REPOSITORY,
  type IDocumentPermissionRepository,
} from './repository/document-permission-repository.interface';
import {
  DOCUMENT_USER_REPOSITORY,
  type IDocumentUserRepository,
} from './repository/document-user-repository.interface';

export type { DocumentAccess } from '../../common/interfaces/document-access.interface';

@Injectable()
export class DocumentAccessService implements IDocumentAccessResolver {
  constructor(
    @Inject(DOCUMENT_PERMISSION_REPOSITORY)
    private readonly permissionRepo: IDocumentPermissionRepository,
    @Inject(DOCUMENT_USER_REPOSITORY)
    private readonly userRepo: IDocumentUserRepository,
  ) {}

  async resolve(user: JwtPayload): Promise<DocumentAccess> {
    const superAdmin = isSuperAdmin(user);
    const [permission, dbUser] = await Promise.all([
      this.permissionRepo.findByUserId(user.sub),
      this.userRepo.findByIdWithArea(user.sub),
    ]);

    const level: DocumentAccessLevel = superAdmin
      ? 'EDITOR'
      : (permission?.permission ?? 'VIEWER');

    return {
      level,
      canView: level !== 'NONE',
      canEdit: level === 'EDITOR',
      canCreateRootFolder: level === 'EDITOR',
      canManagePermissions: superAdmin,
      areaId: dbUser?.area?.id_area ?? null,
      areaName: dbUser?.area?.nombre_area ?? null,
      activeSedeId: user.sede_activa?.sede_id ?? dbUser?.sede_id ?? null,
    };
  }
}
