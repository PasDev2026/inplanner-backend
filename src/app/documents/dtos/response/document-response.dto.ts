import { DocumentEntity } from '../../entities/document.entity';
import { getUserDisplayName } from '../../utils/document-file.util';

export interface DocumentUploaderDto {
  id: string;
  name: string;
}

export interface DocumentResponseOptions {
  folderPath: string;
  folderPrivacyLevel: number;
}

export class DocumentResponseDto {
  id: string;
  folderId: string;
  folderPath: string;
  folderPrivacyLevel: number;
  fileName: string;
  mimeType: string;
  extension: string;
  bytes: number;
  uploadedBy: DocumentUploaderDto | null;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(
    entity: DocumentEntity,
    options: DocumentResponseOptions,
  ): DocumentResponseDto {
    const dto = new DocumentResponseDto();
    dto.id = entity.id_document;
    dto.folderId = entity.folder_id;
    dto.folderPath = options.folderPath;
    dto.folderPrivacyLevel = options.folderPrivacyLevel;
    dto.fileName = entity.file_name;
    dto.mimeType = entity.mime_type;
    dto.extension = entity.extension;
    dto.bytes = entity.bytes;
    dto.uploadedBy = entity.uploadedBy
      ? {
          id: entity.uploadedBy.id_user,
          name: getUserDisplayName(entity.uploadedBy),
        }
      : null;
    dto.createdAt = entity.created_at;
    dto.updatedAt = entity.updated_at;
    return dto;
  }
}
