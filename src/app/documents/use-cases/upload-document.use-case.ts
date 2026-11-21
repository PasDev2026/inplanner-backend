import {
  BadRequestException,
  Inject,
  Injectable,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { DocumentStorageService } from '../document-storage.service';
import { toDocumentResponse } from '../mappers/document-response.mapper';
import { DOCUMENT_MAX_FILE_SIZE } from '../documents.constants';
import {
  isAllowedDocumentFile,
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

@Injectable()
export class UploadDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly visibility: DocumentVisibilityService,
    private readonly storage: DocumentStorageService,
  ) {}

  async execute(
    file: Express.Multer.File,
    folderId: string,
    user: JwtPayload,
    access: DocumentAccess,
  ) {
    if (!file) {
      throw new BadRequestException('Archivo requerido');
    }

    if (file.size === 0) {
      throw new BadRequestException('El archivo está vacío');
    }

    if (!isUUID(folderId)) {
      throw new BadRequestException('folderId inválido');
    }

    if (file.size > DOCUMENT_MAX_FILE_SIZE) {
      throw new BadRequestException(
        `El archivo supera el tamaño máximo de ${Math.round(
          DOCUMENT_MAX_FILE_SIZE / 1024 / 1024,
        )} MB`,
      );
    }

    const folder = await this.visibility.findVisibleFolderOrFail(
      folderId,
      user,
      access,
    );
    await this.visibility.assertCanEditFolder(
      folder,
      user,
      access,
      'No tienes permisos para subir documentos a esta carpeta',
    );

    if (!isAllowedDocumentFile(file.originalname, file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        'Formato de archivo no permitido',
      );
    }

    const fileName = normalizeFileName(file.originalname);
    if (!fileName) {
      throw new BadRequestException('Nombre de archivo inválido');
    }

    const uploaded = await this.storage.upload(file, user.sub);
    const document = this.documentRepo.create({
      folder_id: folder.id_folder,
      file_name: fileName,
      storage_key: uploaded.storageKey,
      mime_type: file.mimetype,
      extension: uploaded.extension,
      bytes: file.size,
      uploaded_by_id: user.sub,
    });

    try {
      const saved = await this.documentRepo.save(document);
      const loaded = await this.documentRepo.findByIdWithRelations(
        saved.id_document,
      );
      const pathMap = await this.folderRepo.findPathMap();
      return toDocumentResponse(loaded ?? saved, pathMap);
    } catch (error) {
      await this.storage.delete(uploaded.storageKey).catch(() => undefined);
      throw error;
    }
  }
}
