import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { CreateFolderDto } from '../dtos/create-folder.dto';
import { FolderResponseDto } from '../dtos/response/folder-response.dto';
import { DocumentFolderPrivacyService } from '../document-folder-privacy.service';
import { DocumentVisibilityService } from '../document-visibility.service';
import { getFolderDepth } from '../utils/document-folder-path.util';
import { normalizeFolderName } from '../utils/document-folder.util';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import { FindFolderUseCase } from './find-folder.use-case';

@Injectable()
export class CreateFolderUseCase {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly privacy: DocumentFolderPrivacyService,
    private readonly visibility: DocumentVisibilityService,
    private readonly findFolder: FindFolderUseCase,
  ) {}

  async execute(
    dto: CreateFolderDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    if (!access.canEdit) {
      throw new ForbiddenException('No tienes permisos para crear carpetas');
    }

    const name = normalizeFolderName(dto.name);
    const isRoot = !dto.parentId;

    if (!isRoot) {
      return this.createChild(dto.parentId!, name, user, access);
    }

    const privacy = await this.privacy.resolveRootPrivacy(dto, user, access);

    const saved = await this.folderRepo.save(
      this.folderRepo.create({
        name,
        parent_id: null,
        root_folder_id: null,
        owner_id: privacy.ownerId,
        privacy_level: privacy.privacyLevel,
        area_id: privacy.areaId,
        sede_id: privacy.sedeId,
        created_by_id: user.sub,
      }),
    );

    if (
      privacy.replaceMentioned &&
      privacy.mentionedUserIds &&
      privacy.mentionedUserIds.length > 0
    ) {
      await this.privacy.replaceMembers(
        saved.id_folder,
        privacy.mentionedUserIds,
        user.sub,
      );
    }

    return this.findFolder.execute(saved.id_folder, user, access);
  }

  private async createChild(
    parentId: string,
    name: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    const parent = await this.visibility.findVisibleFolderOrFail(
      parentId,
      user,
      access,
    );
    await this.visibility.assertCanEditFolder(
      parent,
      user,
      access,
      'No tienes permisos para editar la carpeta padre',
    );

    const pathMap = await this.folderRepo.findPathMap();
    if (getFolderDepth(parent.id_folder, pathMap) >= 20) {
      throw new BadRequestException(
        'La carpeta supera la profundidad máxima de 20 niveles',
      );
    }

    const rootId = parent.root_folder_id ?? parent.id_folder;
    const saved = await this.folderRepo.save(
      this.folderRepo.create({
        name,
        parent_id: parent.id_folder,
        root_folder_id: rootId,
        owner_id: parent.owner_id,
        privacy_level: parent.privacy_level,
        area_id: parent.area_id,
        sede_id: parent.sede_id,
        created_by_id: user.sub,
      }),
    );

    return this.findFolder.execute(saved.id_folder, user, access);
  }
}
