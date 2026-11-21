import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class RestoreDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{ id: string; restoredAt: Date }> {
    const document = await this.documentRepo.findDeletedByIdWithFolder(id);

    if (!document || !document.folder) {
      throw new NotFoundException('Documento no encontrado en la papelera');
    }

    if (document.folder.deleted_at) {
      throw new ConflictException('Restaura la carpeta primero');
    }

    if (!(await this.visibility.canEditFolder(document.folder, user, access))) {
      throw new ForbiddenException(
        'No tienes permisos para restaurar este documento',
      );
    }

    const restoredAt = new Date();
    document.deleted_at = null;
    document.deleted_by_id = null;
    document.deleted_by_name = null;
    document.deleted_batch_id = null;
    document.updated_by_id = user.sub;
    await this.documentRepo.save(document);

    return { id: document.id_document, restoredAt };
  }
}
