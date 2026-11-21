import { InjectionToken } from '@nestjs/common';
import { DocumentEntity } from '../entities/document.entity';
import { QueryDocumentDto } from '../dtos/query-document.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';

export const DOCUMENT_REPOSITORY = 'DOCUMENT_REPOSITORY' as InjectionToken;

export interface IDocumentRepository {
  create(partial: Partial<DocumentEntity>): DocumentEntity;

  save(document: DocumentEntity): Promise<DocumentEntity>;

  findByIdWithRelations(
    id: string,
    includeDeleted?: boolean,
  ): Promise<DocumentEntity | null>;

  findDeletedByIdWithFolder(id: string): Promise<DocumentEntity | null>;

  findWithPagination(
    query: QueryDocumentDto,
    folderIds: string[],
  ): Promise<PaginatedResult<DocumentEntity>>;

  findDeletedWithFolder(): Promise<DocumentEntity[]>;

  countByFolderId(folderId: string): Promise<number>;

  countByFolderIds(folderIds: string[]): Promise<number>;

  countByFolderIdsGrouped(folderIds: string[]): Promise<Map<string, number>>;

  countByBatch(batchId: string): Promise<number>;
}
