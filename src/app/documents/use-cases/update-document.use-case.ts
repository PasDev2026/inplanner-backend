import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { UpdateDocumentDto } from '../dtos/update-document.dto';
import { DocumentResponseDto } from '../dtos/response/document-response.dto';
import { toDocumentResponse } from '../mappers/document-response.mapper';
import {
  getFileExtension,
  normalizeFileName,
} from '../utils/document-file.util';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';
import { FindDocumentUseCase } from './find-document.use-case';

@Injectable()
export class UpdateDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly visibility: DocumentVisibilityService,
    private readonly findDocument: FindDocumentUseCase,
  ) {}

  async execute(
    id: string,
    dto: UpdateDocumentDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentResponseDto> {
    const document = await this.findDocument.findVisibleDocument(
      id,
      user,
      access,
    );

    await this.visibility.assertCanEditFolder(
      document.folder,
      user,
      access,
      'No tienes permisos para editar este documento',
    );

    if (dto.folderId && dto.folderId !== document.folder_id) {
      const target = await this.visibility.findVisibleFolderOrFail(
        dto.folderId,
        user,
        access,
      );
      await this.visibility.assertCanEditFolder(
        target,
        user,
        access,
        'No tienes permisos para editar la carpeta destino',
      );

      document.folder_id = target.id_folder;
      document.folder = target;
    }

    if (dto.fileName !== undefined) {
      this.rename(document, dto.fileName);
    }

    document.updated_by_id = user.sub;
    const saved = await this.documentRepo.save(document);
    const loaded = await this.documentRepo.findByIdWithRelations(
      saved.id_document,
    );
    const pathMap = await this.folderRepo.findPathMap();

    return toDocumentResponse(loaded ?? saved, pathMap);
  }

  private rename(
    document: import('../entities/document.entity').DocumentEntity,
    fileName: string,
  ): void {
    const name = normalizeFileName(fileName);
    if (!name) {
      throw new BadRequestException('Nombre de archivo inválido');
    }

    const originalExtension = document.extension.toLowerCase();
    const newExtension = getFileExtension(name);
    if (newExtension && newExtension !== originalExtension) {
      throw new BadRequestException(
        'No puedes cambiar la extensión del documento',
      );
    }

    document.file_name = newExtension ? name : `${name}${originalExtension}`;
  }
}
