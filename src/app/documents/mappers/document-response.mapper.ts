import type { FolderPathMap } from '../utils/document-folder-path.util';
import { buildFolderBreadcrumb } from '../utils/document-folder-path.util';
import { DocumentEntity } from '../entities/document.entity';
import { DocumentResponseDto } from '../dtos/response/document-response.dto';

export function toDocumentResponse(
  document: DocumentEntity,
  pathMap: FolderPathMap,
): DocumentResponseDto {
  const folderPath = buildFolderBreadcrumb(document.folder_id, pathMap)
    .map((part) => part.name)
    .join(' / ');

  return DocumentResponseDto.fromEntity(document, {
    folderPath,
    folderPrivacyLevel: document.folder?.privacy_level ?? 0,
  });
}
