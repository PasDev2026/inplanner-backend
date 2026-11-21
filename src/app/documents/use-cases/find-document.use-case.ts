import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { toDocumentResponse } from '../mappers/document-response.mapper';
import { DocumentResponseDto } from '../dtos/response/document-response.dto';
import { DocumentEntity } from '../entities/document.entity';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class FindDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentResponseDto> {
    const document = await this.findVisibleDocument(id, user, access);
    const pathMap = await this.folderRepo.findPathMap();
    return toDocumentResponse(document, pathMap);
  }

  async findVisibleDocument(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentEntity> {
    const document = await this.documentRepo.findByIdWithRelations(id);

    if (!document || !document.folder) {
      throw new NotFoundException('Documento no encontrado');
    }

    if (!(await this.visibility.canSeeFolder(document.folder, user, access))) {
      throw new NotFoundException('Documento no encontrado');
    }

    return document;
  }
}
