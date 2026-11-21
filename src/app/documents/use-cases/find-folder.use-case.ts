import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { PrivacyLevel } from '../../../common/enums/privacy-level.enum';
import { DocumentVisibilityService } from '../document-visibility.service';
import { DocumentFolderPrivacyService } from '../document-folder-privacy.service';
import { buildFolderBreadcrumb } from '../utils/document-folder-path.util';
import { FolderResponseDto } from '../dtos/response/folder-response.dto';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class FindFolderUseCase {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    private readonly visibility: DocumentVisibilityService,
    private readonly privacy: DocumentFolderPrivacyService,
  ) {}

  async execute(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    const folder = await this.visibility.findVisibleFolderOrFail(
      id,
      user,
      access,
    );
    const canEdit = await this.visibility.canEditFolder(folder, user, access);

    const [pathMap, documentsCount, childrenCount] = await Promise.all([
      this.folderRepo.findPathMap(),
      this.documentRepo.countByFolderId(folder.id_folder),
      this.folderRepo.countByParentId(folder.id_folder),
    ]);

    const rootId = folder.root_folder_id ?? folder.id_folder;
    const mentionedUsers =
      folder.privacy_level === PrivacyLevel.SOLO_MENCIONADOS
        ? await this.privacy.getMentionedUsers(rootId)
        : undefined;

    const dto = FolderResponseDto.fromEntity(folder, {
      canEdit,
      documentsCount,
      childrenCount,
      mentionedUsers,
    });

    dto.breadcrumb = buildFolderBreadcrumb(folder.id_folder, pathMap);

    return dto;
  }
}
