import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { UpdateFolderDto } from '../dtos/update-folder.dto';
import { FolderResponseDto } from '../dtos/response/folder-response.dto';
import { DocumentFolderEntity } from '../entities/document-folder.entity';
import { DocumentFolderPrivacyService } from '../document-folder-privacy.service';
import { DocumentVisibilityService } from '../document-visibility.service';
import { getFolderDepth } from '../utils/document-folder-path.util';
import { normalizeFolderName } from '../utils/document-folder.util';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_USER_REPOSITORY,
  type IDocumentUserRepository,
} from '../repository/document-user-repository.interface';
import { FindFolderUseCase } from './find-folder.use-case';

@Injectable()
export class UpdateFolderUseCase {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_USER_REPOSITORY)
    private readonly userRepo: IDocumentUserRepository,
    private readonly privacy: DocumentFolderPrivacyService,
    private readonly visibility: DocumentVisibilityService,
    private readonly findFolder: FindFolderUseCase,
  ) {}

  async execute(
    id: string,
    dto: UpdateFolderDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    const folder = await this.visibility.findVisibleFolderOrFail(
      id,
      user,
      access,
    );
    await this.visibility.assertCanEditFolder(folder, user, access);

    const isRoot = folder.parent_id === null;
    const rootId = folder.root_folder_id ?? folder.id_folder;

    if (dto.name !== undefined) {
      this.rename(folder, dto);
    }

    if (dto.parentId !== undefined) {
      const target = await this.visibility.findVisibleFolderOrFail(
        dto.parentId,
        user,
        access,
      );
      await this.move(folder, target, user, access);
    }

    if (this.hasPrivacyChanges(dto)) {
      if (dto.parentId !== undefined) {
        throw new BadRequestException(
          'No puedes cambiar la ubicación y la privacidad en la misma operación',
        );
      }
      if (!isRoot) {
        throw new BadRequestException(
          'La privacidad solo se define en la carpeta raíz',
        );
      }

      await this.updatePrivacy(folder, dto, rootId, user, access);
    }

    if (dto.name !== undefined) {
      folder.updated_by_id = user.sub;
      await this.folderRepo.save(folder);
    }

    return this.findFolder.execute(folder.id_folder, user, access);
  }

  private rename(folder: DocumentFolderEntity, dto: UpdateFolderDto): void {
    const name = normalizeFolderName(dto.name!);

    folder.name = name;
  }

  private async move(
    folder: DocumentFolderEntity,
    target: DocumentFolderEntity,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<void> {
    await this.visibility.assertCanEditFolder(
      target,
      user,
      access,
      'No tienes permisos para editar la carpeta destino',
    );

    if (folder.id_folder === target.id_folder) {
      throw new BadRequestException(
        'No puedes mover una carpeta sobre sí misma',
      );
    }

    if (folder.parent_id === target.id_folder) {
      return;
    }

    const subtreeIds = await this.folderRepo.getSubtreeIds(folder.id_folder);
    if (subtreeIds.includes(target.id_folder)) {
      throw new BadRequestException(
        'No puedes mover una carpeta dentro de una de sus descendientes',
      );
    }

    const pathMap = await this.folderRepo.findPathMap();
    if (getFolderDepth(target.id_folder, pathMap) >= 20) {
      throw new BadRequestException(
        'La carpeta supera la profundidad máxima de 20 niveles',
      );
    }

    const isRoot = folder.parent_id === null;
    const targetRootId = target.root_folder_id ?? target.id_folder;
    const currentRootId = folder.root_folder_id ?? folder.id_folder;

    if (isRoot && !access.canManagePermissions) {
      throw new ForbiddenException(
        'Solo el superadministrador puede mover una carpeta raíz',
      );
    }

    if (
      !isRoot &&
      targetRootId !== currentRootId &&
      !access.canManagePermissions
    ) {
      throw new ForbiddenException(
        'Solo el superadministrador puede mover una carpeta a otra raíz',
      );
    }

    const targetRoot = await this.folderRepo.findById(targetRootId, {
      includeDeleted: true,
    });
    if (!targetRoot) {
      throw new NotFoundException('Carpeta raíz destino no encontrada');
    }

    const applyTargetRootPrivacy = targetRootId !== currentRootId || isRoot;

    await this.folderRepo.moveSubtree({
      folderId: folder.id_folder,
      targetId: target.id_folder,
      currentRootFolderId: currentRootId,
      targetRootFolderId: targetRootId,
      subtreeIds,
      applyTargetRootPrivacy,
      targetRootPrivacyLevel: targetRoot.privacy_level,
      targetRootAreaId: targetRoot.area_id,
      targetRootSedeId: targetRoot.sede_id,
      targetRootOwnerId: targetRoot.owner_id,
      actorId: user.sub,
    });

    folder.parent_id = target.id_folder;
    folder.updated_by_id = user.sub;

    if (applyTargetRootPrivacy) {
      folder.root_folder_id = targetRootId;
      folder.privacy_level = targetRoot.privacy_level;
      folder.area_id = targetRoot.area_id;
      folder.sede_id = targetRoot.sede_id;
      folder.owner_id = targetRoot.owner_id;
    }
  }

  private async updatePrivacy(
    folder: DocumentFolderEntity,
    dto: UpdateFolderDto,
    rootId: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<void> {
    const privacy = await this.privacy.resolveRootPrivacy(
      dto,
      user,
      access,
      folder,
    );

    if (dto.ownerId !== undefined) {
      if (!access.canManagePermissions) {
        throw new ForbiddenException(
          'Solo el superadministrador puede reasignar el dueño',
        );
      }

      const newOwner = await this.userRepo.findActiveById(dto.ownerId);
      if (!newOwner) {
        throw new BadRequestException(
          'El nuevo dueño no existe o está inactivo',
        );
      }

      privacy.ownerId = dto.ownerId;
    }

    folder.privacy_level = privacy.privacyLevel;
    folder.area_id = privacy.areaId;
    folder.sede_id = privacy.sedeId;
    folder.owner_id = privacy.ownerId;
    folder.updated_by_id = user.sub;

    await this.privacy.cascadeRootPrivacy(rootId, privacy, user.sub);

    if (privacy.replaceMentioned) {
      await this.privacy.replaceMembers(
        rootId,
        privacy.mentionedUserIds ?? [],
        user.sub,
      );
    }
  }

  private hasPrivacyChanges(dto: UpdateFolderDto): boolean {
    return (
      dto.privacyLevel !== undefined ||
      dto.areaId !== undefined ||
      dto.sedeId !== undefined ||
      dto.mentionedUserIds !== undefined ||
      dto.ownerId !== undefined
    );
  }
}
