import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { getUserDisplayName } from '../utils/document-file.util';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';
import { FindDocumentUseCase } from './find-document.use-case';

@Injectable()
export class DeleteDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    private readonly visibility: DocumentVisibilityService,
    private readonly findDocument: FindDocumentUseCase,
  ) {}

  async execute(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{ id: string; deletedAt: Date; batchId: string }> {
    const document = await this.findDocument.findVisibleDocument(
      id,
      user,
      access,
    );

    if (!(await this.visibility.canEditFolder(document.folder, user, access))) {
      throw new ForbiddenException(
        'No tienes permisos para eliminar este documento',
      );
    }

    const batchId = randomUUID();
    const deletedAt = new Date();

    document.deleted_at = deletedAt;
    document.deleted_by_id = user.sub;
    document.deleted_by_name = getUserDisplayName(user);
    document.deleted_batch_id = batchId;

    await this.documentRepo.save(document);

    return { id: document.id_document, deletedAt, batchId };
  }
}
