import { InjectionToken } from '@nestjs/common';
import { DocumentFolderEntity } from '../entities/document-folder.entity';
import type { FolderPathMap } from '../utils/document-folder-path.util';

export const DOCUMENT_FOLDER_REPOSITORY =
  'DOCUMENT_FOLDER_REPOSITORY' as InjectionToken;

export interface FolderVisibilityScope {
  userId: string;
  areaId: number | null;
  sedeIds: string[];
  unrestricted: boolean;
}

export interface DocumentFolderFindOptions {
  withRelations?: boolean;
  includeDeleted?: boolean;
}

export interface FolderSubtreeSoftDelete {
  folderIds: string[];
  actorId: string;
  actorName: string;
  batchId: string;
}

export interface FolderPrivacyCascade {
  rootFolderId: string;
  actorId: string;
  privacyLevel: number;
  areaId: number | null;
  sedeId: string | null;
  ownerId: string;
}

export interface FolderMoveMutation {
  folderId: string;
  targetId: string;
  currentRootFolderId: string;
  targetRootFolderId: string;
  subtreeIds: string[];
  applyTargetRootPrivacy: boolean;
  targetRootPrivacyLevel: number;
  targetRootAreaId: number | null;
  targetRootSedeId: string | null;
  targetRootOwnerId: string;
  actorId: string;
}

export interface FolderBatchRestore {
  folderId: string;
  batchId: string;
  name: string;
  actorId: string;
}

export interface IDocumentFolderRepository {
  create(partial: Partial<DocumentFolderEntity>): DocumentFolderEntity;

  save(folder: DocumentFolderEntity): Promise<DocumentFolderEntity>;

  findById(
    id: string,
    options?: DocumentFolderFindOptions,
  ): Promise<DocumentFolderEntity | null>;

  findDeletedById(id: string): Promise<DocumentFolderEntity | null>;

  findVisibleRootIds(scope: FolderVisibilityScope): Promise<string[]>;

  findIdsByRootIds(rootIds: string[]): Promise<string[]>;

  findTreeByRootIds(rootIds: string[]): Promise<DocumentFolderEntity[]>;

  findPathMap(): Promise<FolderPathMap>;

  getSubtreeIds(folderId: string): Promise<string[]>;

  countByParentId(parentId: string): Promise<number>;

  countByBatch(batchId: string): Promise<number>;

  findDeletedWithRelations(): Promise<DocumentFolderEntity[]>;

  softDeleteSubtreeWithDocuments(input: FolderSubtreeSoftDelete): Promise<void>;

  cascadeRootPrivacy(input: FolderPrivacyCascade): Promise<void>;

  moveSubtree(input: FolderMoveMutation): Promise<void>;

  restoreBatch(input: FolderBatchRestore): Promise<void>;
}
