import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { FolderTreeResponseDto } from '../dtos/response/folder-tree-response.dto';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class FindFolderTreeUseCase {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderTreeResponseDto[]> {
    const rootIds = await this.visibility.getVisibleRootIds(user, access);
    if (rootIds.length === 0) {
      return [];
    }

    const folders = await this.folderRepo.findTreeByRootIds(rootIds);
    if (folders.length === 0) {
      return [];
    }

    const counts = await this.documentRepo.countByFolderIdsGrouped(
      folders.map((folder) => folder.id_folder),
    );

    const dtoMap = new Map<string, FolderTreeResponseDto>();
    for (const folder of folders) {
      dtoMap.set(
        folder.id_folder,
        FolderTreeResponseDto.fromEntity(folder, {
          canEdit: access.canEdit,
          documentsCount: counts.get(folder.id_folder) ?? 0,
        }),
      );
    }

    for (const folder of folders) {
      if (!folder.parent_id) {
        continue;
      }

      const parent = dtoMap.get(folder.parent_id);
      const dto = dtoMap.get(folder.id_folder);
      if (parent && dto) {
        parent.children.push(dto);
      }
    }

    const roots = rootIds
      .map((id) => dtoMap.get(id))
      .filter((root): root is FolderTreeResponseDto => Boolean(root));

    for (const root of roots) {
      root.childrenCount = root.children.length;
    }

    return roots.sort((a, b) => a.name.localeCompare(b.name));
  }
}
