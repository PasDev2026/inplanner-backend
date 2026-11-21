import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { RestoreFolderDto } from '../dtos/restore-folder.dto';
import { normalizeFolderName } from '../utils/document-folder.util';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class RestoreFolderUseCase {
  constructor(
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    id: string,
    dto: RestoreFolderDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{
    batchId: string;
    foldersRestored: number;
    documentsRestored: number;
  }> {
    const folder = await this.folderRepo.findDeletedById(id);

    if (!folder) {
      throw new NotFoundException('Carpeta no encontrada en la papelera');
    }

    if (!(await this.visibility.canSeeFolder(folder, user, access))) {
      throw new NotFoundException('Carpeta no encontrada en la papelera');
    }

    if (!(await this.visibility.canEditFolder(folder, user, access))) {
      throw new ForbiddenException(
        'No tienes permisos para restaurar esta carpeta',
      );
    }

    if (folder.parent_id) {
      const parent = await this.folderRepo.findById(folder.parent_id, {
        includeDeleted: true,
      });
      if (!parent || parent.deleted_at) {
        throw new ConflictException('Restaura la carpeta padre primero');
      }
    }

    const name = dto.name ? normalizeFolderName(dto.name) : folder.name;

    const batchId = folder.deleted_batch_id;
    if (!batchId) {
      throw new BadRequestException(
        'La carpeta no tiene un lote de borrado válido',
      );
    }

    const [foldersRestored, documentsRestored] = await Promise.all([
      this.folderRepo.countByBatch(batchId),
      this.documentRepo.countByBatch(batchId),
    ]);

    await this.folderRepo.restoreBatch({
      folderId: folder.id_folder,
      batchId,
      name,
      actorId: user.sub,
    });

    return { batchId, foldersRestored, documentsRestored };
  }
}
