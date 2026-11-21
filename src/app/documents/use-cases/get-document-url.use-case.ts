import { BadRequestException, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentStorageService } from '../document-storage.service';
import { isPreviewableMime } from '../utils/document-file.util';
import { FindDocumentUseCase } from './find-document.use-case';

@Injectable()
export class GetDocumentUrlUseCase {
  constructor(
    private readonly storage: DocumentStorageService,
    private readonly findDocument: FindDocumentUseCase,
  ) {}

  async execute(
    id: string,
    mode: 'preview' | 'download',
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{
    url: string;
    expiresInSeconds: number;
    fileName: string;
    mimeType: string;
  }> {
    const document = await this.findDocument.findVisibleDocument(
      id,
      user,
      access,
    );

    if (mode === 'preview' && !isPreviewableMime(document.mime_type)) {
      throw new BadRequestException(
        'Este tipo de archivo no se puede previsualizar; usa mode=download',
      );
    }

    const signed = await this.storage.getDownloadUrl(
      document.storage_key,
      document.file_name,
      document.mime_type,
      mode,
    );

    return {
      ...signed,
      fileName: document.file_name,
      mimeType: document.mime_type,
    };
  }
}
