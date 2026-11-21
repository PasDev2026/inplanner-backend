import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { QueryTrashDto } from '../dtos/query-trash.dto';
import { TrashResponseDto } from '../dtos/response/trash-response.dto';
import type { PaginatedResult } from '../../../common/interfaces/pagination.interface';
import { DocumentFolderEntity } from '../entities/document-folder.entity';
import { DocumentEntity } from '../entities/document.entity';
import { DocumentVisibilityService } from '../document-visibility.service';
import {
  buildFolderBreadcrumb,
  type FolderPathMap,
} from '../utils/document-folder-path.util';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class ListTrashUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    query: QueryTrashDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<PaginatedResult<TrashResponseDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 30;

    const [deletedFolders, deletedDocuments, pathMap] = await Promise.all([
      this.folderRepo.findDeletedWithRelations(),
      this.documentRepo.findDeletedWithFolder(),
      this.folderRepo.findPathMap(),
    ]);

    const folderBatches = this.groupFoldersByBatch(deletedFolders);
    const documentsByBatch = this.groupDocumentsByBatch(deletedDocuments);
    const items: TrashResponseDto[] = [];

    if (query.type !== 'document') {
      for (const [batchId, foldersInBatch] of folderBatches) {
        const top = this.pickTopFolder(foldersInBatch);
        if (!top || !(await this.visibility.canSeeFolder(top, user, access))) {
          continue;
        }

        items.push(
          this.buildFolderTrashItem(
            top,
            foldersInBatch,
            documentsByBatch.get(batchId) ?? [],
            pathMap,
          ),
        );
      }
    }

    if (query.type !== 'folder') {
      for (const document of deletedDocuments) {
        if (!document.folder) {
          continue;
        }

        const batchId = document.deleted_batch_id;
        if (batchId && folderBatches.has(batchId)) {
          continue;
        }

        if (
          !(await this.visibility.canSeeFolder(document.folder, user, access))
        ) {
          continue;
        }

        items.push(this.buildDocumentTrashItem(document, pathMap));
      }
    }

    items.sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());
    const total = items.length;
    const start = (page - 1) * limit;

    return {
      data: items.slice(start, start + limit),
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  private groupFoldersByBatch(
    folders: DocumentFolderEntity[],
  ): Map<string, DocumentFolderEntity[]> {
    const batches = new Map<string, DocumentFolderEntity[]>();

    for (const folder of folders) {
      if (!folder.deleted_batch_id) {
        continue;
      }
      const batch = batches.get(folder.deleted_batch_id) ?? [];
      batch.push(folder);
      batches.set(folder.deleted_batch_id, batch);
    }

    return batches;
  }

  private groupDocumentsByBatch(
    documents: DocumentEntity[],
  ): Map<string, DocumentEntity[]> {
    const batches = new Map<string, DocumentEntity[]>();

    for (const document of documents) {
      if (!document.deleted_batch_id) {
        continue;
      }
      const batch = batches.get(document.deleted_batch_id) ?? [];
      batch.push(document);
      batches.set(document.deleted_batch_id, batch);
    }

    return batches;
  }

  private buildFolderTrashItem(
    top: DocumentFolderEntity,
    folders: DocumentFolderEntity[],
    documents: DocumentEntity[],
    pathMap: FolderPathMap,
  ): TrashResponseDto {
    return {
      type: 'folder',
      id: top.id_folder,
      name: top.name,
      path: this.buildPath(top.id_folder, pathMap),
      privacyLevel: top.privacy_level,
      batchId: top.deleted_batch_id,
      deletedAt: top.deleted_at!,
      deletedBy: {
        id: top.deleted_by_id,
        name: top.deleted_by_name,
      },
      foldersCount: folders.length,
      documentsCount: documents.length,
    };
  }

  private buildDocumentTrashItem(
    document: DocumentEntity,
    pathMap: FolderPathMap,
  ): TrashResponseDto {
    return {
      type: 'document',
      id: document.id_document,
      name: document.file_name,
      path: this.buildPath(document.folder_id, pathMap),
      privacyLevel: document.folder.privacy_level,
      batchId: document.deleted_batch_id,
      deletedAt: document.deleted_at!,
      deletedBy: {
        id: document.deleted_by_id,
        name: document.deleted_by_name,
      },
      foldersCount: 0,
      documentsCount: 1,
    };
  }

  private buildPath(folderId: string, pathMap: FolderPathMap): string {
    return buildFolderBreadcrumb(folderId, pathMap)
      .map((part) => part.name)
      .join(' / ');
  }

  private pickTopFolder(
    folders: DocumentFolderEntity[],
  ): DocumentFolderEntity | null {
    if (folders.length === 0) {
      return null;
    }

    const ids = new Set(folders.map((folder) => folder.id_folder));
    const roots = folders.filter(
      (folder) => !folder.parent_id || !ids.has(folder.parent_id),
    );

    return (roots.length > 0 ? roots : folders).sort((a, b) =>
      a.name.localeCompare(b.name),
    )[0];
  }
}
