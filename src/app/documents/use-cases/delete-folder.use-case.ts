import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { getUserDisplayName } from '../utils/document-file.util';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class DeleteFolderUseCase {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{
    foldersDeleted: number;
    documentsDeleted: number;
    batchId: string;
  }> {
    const folder = await this.visibility.findVisibleFolderOrFail(
      id,
      user,
      access,
    );

    if (!(await this.visibility.canEditFolder(folder, user, access))) {
      throw new ForbiddenException(
        'No tienes permisos para eliminar esta carpeta',
      );
    }

    const batchId = randomUUID();
    const folderIds = await this.folderRepo.getSubtreeIds(folder.id_folder);
    const documents = await this.documentRepo.countByFolderIds(folderIds);

    await this.folderRepo.softDeleteSubtreeWithDocuments({
      folderIds,
      actorId: user.sub,
      actorName: getUserDisplayName(user),
      batchId,
    });

    return {
      foldersDeleted: folderIds.length,
      documentsDeleted: documents,
      batchId,
    };
  }
}
