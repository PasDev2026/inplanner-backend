import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrivacyLevel } from '../../common/enums/privacy-level.enum';
import {
  isSuperAdmin,
  userSedeIds,
} from '../../common/helpers/user-auth.helper';
import type { JwtPayload } from '../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../common/interfaces/document-access.interface';
import { DocumentFolderEntity } from './entities/document-folder.entity';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from './repository/document-folder-repository.interface';
import {
  DOCUMENT_FOLDER_MEMBER_REPOSITORY,
  type IDocumentFolderMemberRepository,
} from './repository/document-folder-member-repository.interface';

export interface PrivacyFields {
  ownerId: string;
  privacyLevel: PrivacyLevel;
  areaId: number | null;
  sedeId: string | null;
  rootId?: string;
  mentionedUserIds?: string[];
}

@Injectable()
export class DocumentVisibilityService {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_FOLDER_MEMBER_REPOSITORY)
    private readonly memberRepo: IDocumentFolderMemberRepository,
  ) {}

  async getVisibleRootIds(
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<string[]> {
    if (access.level === 'NONE') {
      return [];
    }

    return this.folderRepo.findVisibleRootIds({
      userId: user.sub,
      areaId: access.areaId,
      sedeIds: userSedeIds(user),
      unrestricted: access.canManagePermissions,
    });
  }

  async getVisibleFolderIds(
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<string[]> {
    const rootIds = await this.getVisibleRootIds(user, access);
    if (rootIds.length === 0) {
      return [];
    }

    return this.folderRepo.findIdsByRootIds(rootIds);
  }

  async findVisibleFolderOrFail(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentFolderEntity> {
    const folder = await this.folderRepo.findById(id, {
      withRelations: true,
    });

    if (!folder || !(await this.canSeeFolder(folder, user, access))) {
      throw new NotFoundException('Carpeta no encontrada');
    }

    return folder;
  }

  async assertCanEditFolder(
    folder: DocumentFolderEntity,
    user: JwtPayload,
    access: DocumentAccess,
    message = 'No tienes permisos para editar esta carpeta',
  ): Promise<void> {
    if (!(await this.canEditFolder(folder, user, access))) {
      throw new ForbiddenException(message);
    }
  }

  async canSeeFolder(
    folder: DocumentFolderEntity,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<boolean> {
    return this.canSeePrivacy(
      {
        ownerId: folder.owner_id,
        privacyLevel: folder.privacy_level,
        areaId: folder.area_id,
        sedeId: folder.sede_id,
        rootId: folder.root_folder_id ?? folder.id_folder,
      },
      user,
      access,
    );
  }

  async canEditFolder(
    folder: DocumentFolderEntity,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<boolean> {
    if (access.level !== 'EDITOR') {
      return false;
    }
    return this.canSeeFolder(folder, user, access);
  }

  async canSeePrivacy(
    input: PrivacyFields,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<boolean> {
    if (access.level === 'NONE') {
      return false;
    }

    if (isSuperAdmin(user)) {
      return true;
    }

    if (input.ownerId === user.sub) {
      return true;
    }

    switch (input.privacyLevel) {
      case PrivacyLevel.PUBLICO:
        return true;
      case PrivacyLevel.SOLO_AREA:
        return input.areaId !== null && input.areaId === access.areaId;
      case PrivacyLevel.SOLO_SEDE:
        return (
          input.sedeId !== null && userSedeIds(user).includes(input.sedeId)
        );
      case PrivacyLevel.SOLO_MENCIONADOS:
        if (input.mentionedUserIds) {
          return input.mentionedUserIds.includes(user.sub);
        }
        if (!input.rootId) {
          return false;
        }
        return this.memberRepo.exists(input.rootId, user.sub);
      case PrivacyLevel.PRIVADO:
        return false;
      default:
        return false;
    }
  }
}
