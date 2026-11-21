import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrivacyLevel } from '../../common/enums/privacy-level.enum';
import { isSuperAdmin } from '../../common/helpers/user-auth.helper';
import type { JwtPayload } from '../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../common/interfaces/document-access.interface';
import { DocumentFolderEntity } from './entities/document-folder.entity';
import { DocumentFolderMemberEntity } from './entities/document-folder-member.entity';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from './repository/document-folder-repository.interface';
import {
  DOCUMENT_FOLDER_MEMBER_REPOSITORY,
  type IDocumentFolderMemberRepository,
} from './repository/document-folder-member-repository.interface';
import {
  DOCUMENT_USER_REPOSITORY,
  type IDocumentUserRepository,
} from './repository/document-user-repository.interface';
import { DocumentVisibilityService } from './document-visibility.service';
import { getUserDisplayName } from './utils/document-file.util';

export interface ResolvedFolderPrivacy {
  privacyLevel: PrivacyLevel;
  ownerId: string;
  areaId: number | null;
  sedeId: string | null;
  mentionedUserIds?: string[];
  replaceMentioned: boolean;
}

export interface FolderPrivacyInput {
  privacyLevel?: number;
  areaId?: number;
  sedeId?: string;
  mentionedUserIds?: string[];
}

@Injectable()
export class DocumentFolderPrivacyService {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_FOLDER_MEMBER_REPOSITORY)
    private readonly memberRepo: IDocumentFolderMemberRepository,
    @Inject(DOCUMENT_USER_REPOSITORY)
    private readonly userRepo: IDocumentUserRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async resolveRootPrivacy(
    input: FolderPrivacyInput,
    user: JwtPayload,
    access: DocumentAccess,
    existing?: DocumentFolderEntity,
  ): Promise<ResolvedFolderPrivacy> {
    const privacyLevel = this.toPrivacyLevel(
      input.privacyLevel ?? existing?.privacy_level ?? PrivacyLevel.PUBLICO,
    );

    const ownerId = existing?.owner_id ?? user.sub;
    const areaId = input.areaId ?? existing?.area_id ?? access.areaId;
    const sedeId = input.sedeId ?? existing?.sede_id ?? access.activeSedeId;

    if (!isSuperAdmin(user)) {
      if (input.areaId !== undefined && input.areaId !== access.areaId) {
        throw new ForbiddenException(
          'No puedes usar un área distinta a la tuya',
        );
      }
      if (input.sedeId !== undefined && input.sedeId !== access.activeSedeId) {
        throw new ForbiddenException(
          'No puedes usar una sede distinta a la tuya',
        );
      }
    }

    if (privacyLevel === PrivacyLevel.SOLO_AREA && areaId === null) {
      throw new BadRequestException(
        'La privacidad "Solo mi área" requiere un área',
      );
    }

    if (privacyLevel === PrivacyLevel.SOLO_SEDE && sedeId === null) {
      throw new BadRequestException(
        'La privacidad "Solo mi sede" requiere una sede',
      );
    }

    if (
      privacyLevel === PrivacyLevel.PRIVADO &&
      existing &&
      existing.owner_id !== user.sub &&
      !isSuperAdmin(user)
    ) {
      throw new ForbiddenException(
        'Solo el dueño o el superadministrador pueden establecer privacidad privada',
      );
    }

    let mentionedUserIds: string[] | undefined;
    let replaceMentioned = false;

    if (privacyLevel === PrivacyLevel.SOLO_MENCIONADOS) {
      if (input.mentionedUserIds !== undefined) {
        mentionedUserIds = await this.validateMentionedUsers(
          input.mentionedUserIds,
          ownerId,
        );
        replaceMentioned = true;
      } else if (existing?.privacy_level === PrivacyLevel.SOLO_MENCIONADOS) {
        mentionedUserIds = undefined;
        replaceMentioned = false;
      } else {
        throw new BadRequestException(
          'La privacidad "Solo mencionados" requiere al menos un usuario',
        );
      }
    } else if (existing?.privacy_level === PrivacyLevel.SOLO_MENCIONADOS) {
      replaceMentioned = true;
      mentionedUserIds = [];
    }

    const canStillSee = await this.visibility.canSeePrivacy(
      {
        ownerId,
        privacyLevel,
        areaId,
        sedeId,
        rootId: existing?.root_folder_id ?? existing?.id_folder,
        mentionedUserIds:
          mentionedUserIds ??
          (privacyLevel === PrivacyLevel.SOLO_MENCIONADOS
            ? existing
              ? await this.getMemberIds(
                  existing.root_folder_id ?? existing.id_folder,
                )
              : []
            : undefined),
      },
      user,
      access,
    );

    if (!canStillSee) {
      throw new BadRequestException(
        'La nueva privacidad te dejaría sin acceso a la carpeta',
      );
    }

    return {
      privacyLevel,
      ownerId,
      areaId,
      sedeId,
      mentionedUserIds,
      replaceMentioned,
    };
  }

  async validateMentionedUsers(
    userIds: string[],
    ownerId: string,
  ): Promise<string[]> {
    const uniqueIds = [...new Set(userIds)].filter((id) => id !== ownerId);

    if (uniqueIds.length === 0) {
      throw new BadRequestException(
        'La privacidad "Solo mencionados" requiere al menos un usuario distinto del dueño',
      );
    }

    const users = await this.userRepo.findActiveByIds(uniqueIds);

    if (users.length !== uniqueIds.length) {
      throw new BadRequestException(
        'Uno o más usuarios mencionados no existen o están inactivos',
      );
    }

    return uniqueIds;
  }

  async replaceMembers(
    rootFolderId: string,
    userIds: string[],
    actorId: string,
  ): Promise<void> {
    await this.memberRepo.replace(rootFolderId, userIds, actorId);
  }

  async getMembers(
    rootFolderId: string,
  ): Promise<DocumentFolderMemberEntity[]> {
    return this.memberRepo.findWithUsers(rootFolderId);
  }

  async getMemberIds(rootFolderId: string): Promise<string[]> {
    return this.memberRepo.findUserIds(rootFolderId);
  }

  async getMentionedUsers(
    rootFolderId: string,
  ): Promise<{ id: string; name: string }[]> {
    const members = await this.getMembers(rootFolderId);
    return members
      .filter((member) => member.user)
      .map((member) => ({
        id: member.user.id_user,
        name: getUserDisplayName(member.user),
      }));
  }

  async cascadeRootPrivacy(
    rootFolderId: string,
    fields: ResolvedFolderPrivacy,
    actorId: string,
  ): Promise<void> {
    await this.folderRepo.cascadeRootPrivacy({
      rootFolderId,
      actorId,
      privacyLevel: fields.privacyLevel,
      areaId: fields.areaId,
      sedeId: fields.sedeId,
      ownerId: fields.ownerId,
    });
  }

  async findFolderOrFail(id: string): Promise<DocumentFolderEntity> {
    const folder = await this.folderRepo.findById(id, {
      withRelations: true,
    });

    if (!folder) {
      throw new NotFoundException('Carpeta no encontrada');
    }

    return folder;
  }

  private toPrivacyLevel(value: number): PrivacyLevel {
    switch (value) {
      case 0:
        return PrivacyLevel.PUBLICO;
      case 1:
        return PrivacyLevel.SOLO_AREA;
      case 2:
        return PrivacyLevel.SOLO_SEDE;
      case 3:
        return PrivacyLevel.SOLO_MENCIONADOS;
      case 4:
        return PrivacyLevel.PRIVADO;
      default:
        throw new BadRequestException('Nivel de privacidad inválido');
    }
  }
}
