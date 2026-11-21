import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, IsNull, Not, Repository } from 'typeorm';
import { DocumentFolderEntity } from '../entities/document-folder.entity';
import type {
  DocumentFolderFindOptions,
  FolderBatchRestore,
  FolderMoveMutation,
  FolderPrivacyCascade,
  FolderSubtreeSoftDelete,
  FolderVisibilityScope,
  IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  FolderPathMap,
  FolderPathNode,
} from '../utils/document-folder-path.util';
import { DB_SCHEMA } from '../../../config/schema';
import { PrivacyLevel } from '../../../common/enums/privacy-level.enum';

@Injectable()
export class DocumentFolderTypeormRepository implements IDocumentFolderRepository {
  constructor(
    @InjectRepository(DocumentFolderEntity)
    private readonly repo: Repository<DocumentFolderEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async save(folder: DocumentFolderEntity): Promise<DocumentFolderEntity> {
    return this.repo.save(folder);
  }

  create(partial: Partial<DocumentFolderEntity>): DocumentFolderEntity {
    return this.repo.create(partial);
  }

  async findById(
    id: string,
    options: DocumentFolderFindOptions = {},
  ): Promise<DocumentFolderEntity | null> {
    return this.repo.findOne({
      where: {
        id_folder: id,
        ...(options.includeDeleted ? {} : { deleted_at: IsNull() }),
      },
      relations: options.withRelations
        ? { owner: true, area: true }
        : undefined,
    });
  }

  async findDeletedById(id: string): Promise<DocumentFolderEntity | null> {
    return this.repo.findOne({
      where: { id_folder: id, deleted_at: Not(IsNull()) },
      relations: { owner: true, area: true },
    });
  }

  async findVisibleRootIds(scope: FolderVisibilityScope): Promise<string[]> {
    if (scope.unrestricted) {
      const roots = await this.repo.find({
        select: { id_folder: true },
        where: { parent_id: IsNull(), deleted_at: IsNull() },
      });
      return roots.map((root) => root.id_folder);
    }

    const qb = this.repo
      .createQueryBuilder('folder')
      .select('folder.id_folder', 'id')
      .where('folder.parent_id IS NULL')
      .andWhere('folder.deleted_at IS NULL')
      .andWhere(
        new Brackets((where) => {
          where
            .where('folder.owner_id = :ownerId', { ownerId: scope.userId })
            .orWhere('folder.privacy_level = :publicLevel', {
              publicLevel: PrivacyLevel.PUBLICO,
            });

          if (scope.areaId !== null) {
            where.orWhere(
              '(folder.privacy_level = :areaLevel AND folder.area_id = :areaId)',
              {
                areaLevel: PrivacyLevel.SOLO_AREA,
                areaId: scope.areaId,
              },
            );
          }

          if (scope.sedeIds.length > 0) {
            where.orWhere(
              '(folder.privacy_level = :sedeLevel AND folder.sede_id = ANY(:sedes::uuid[]))',
              {
                sedeLevel: PrivacyLevel.SOLO_SEDE,
                sedes: scope.sedeIds,
              },
            );
          }

          where.orWhere(
            `(folder.privacy_level = :mentionedLevel AND EXISTS (
              SELECT 1
              FROM ${DB_SCHEMA}.document_folder_members member
              WHERE member.folder_id = folder.id_folder
                AND member.user_id = :ownerId
            ))`,
            {
              mentionedLevel: PrivacyLevel.SOLO_MENCIONADOS,
              ownerId: scope.userId,
            },
          );
        }),
      );

    const rows = await qb.getRawMany<{ id: string }>();
    return rows.map((row) => row.id);
  }

  async findIdsByRootIds(rootIds: string[]): Promise<string[]> {
    if (rootIds.length === 0) {
      return [];
    }

    const rows = await this.repo
      .createQueryBuilder('folder')
      .select('folder.id_folder', 'id')
      .where('folder.deleted_at IS NULL')
      .andWhere(
        '(folder.id_folder IN (:...rootIds) OR folder.root_folder_id IN (:...rootIds))',
        { rootIds },
      )
      .getRawMany<{ id: string }>();

    return rows.map((row) => row.id);
  }

  async findTreeByRootIds(rootIds: string[]): Promise<DocumentFolderEntity[]> {
    if (rootIds.length === 0) {
      return [];
    }

    return this.repo
      .createQueryBuilder('folder')
      .leftJoinAndSelect('folder.owner', 'owner')
      .leftJoinAndSelect('folder.area', 'area')
      .where('folder.deleted_at IS NULL')
      .andWhere(
        '(folder.id_folder IN (:...rootIds) OR folder.root_folder_id IN (:...rootIds))',
        { rootIds },
      )
      .orderBy('folder.name', 'ASC')
      .getMany();
  }

  async findPathMap(): Promise<FolderPathMap> {
    const folders = await this.repo.find({
      select: { id_folder: true, name: true, parent_id: true },
    });

    return new Map<string, FolderPathNode>(
      folders.map((folder) => [
        folder.id_folder,
        {
          id_folder: folder.id_folder,
          name: folder.name,
          parent_id: folder.parent_id,
        },
      ]),
    );
  }

  async getSubtreeIds(folderId: string): Promise<string[]> {
    const rows = await this.repo.query<{ id_folder: string }[]>(
      `with recursive subtree as (
         select id_folder
           from ${DB_SCHEMA}.document_folders
          where id_folder = $1
            and deleted_at is null
         union
         select child.id_folder
           from ${DB_SCHEMA}.document_folders child
           join subtree parent on child.parent_id = parent.id_folder
          where child.deleted_at is null
       )
       select id_folder from subtree`,
      [folderId],
    );

    return rows.map((row) => row.id_folder);
  }

  async countByParentId(parentId: string): Promise<number> {
    return this.repo.count({
      where: { parent_id: parentId, deleted_at: IsNull() },
    });
  }

  async countByBatch(batchId: string): Promise<number> {
    return this.repo.count({
      where: { deleted_batch_id: batchId, deleted_at: Not(IsNull()) },
    });
  }

  async findDeletedWithRelations(): Promise<DocumentFolderEntity[]> {
    return this.repo.find({
      where: { deleted_at: Not(IsNull()) },
      relations: { owner: true, area: true },
      order: { deleted_at: 'DESC' },
    });
  }

  async softDeleteSubtreeWithDocuments(
    input: FolderSubtreeSoftDelete,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `update ${DB_SCHEMA}.documents
            set deleted_at = now(),
                deleted_by_id = $1,
                deleted_by_name = $2,
                deleted_batch_id = $3,
                updated_at = now()
          where folder_id = any($4::uuid[])
            and deleted_at is null`,
        [input.actorId, input.actorName, input.batchId, input.folderIds],
      );

      await manager.query(
        `update ${DB_SCHEMA}.document_folders
            set deleted_at = now(),
                deleted_by_id = $1,
                deleted_by_name = $2,
                deleted_batch_id = $3,
                updated_at = now()
          where id_folder = any($4::uuid[])
            and deleted_at is null`,
        [input.actorId, input.actorName, input.batchId, input.folderIds],
      );
    });
  }

  async cascadeRootPrivacy(input: FolderPrivacyCascade): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(DocumentFolderEntity)
      .set({
        privacy_level: input.privacyLevel,
        area_id: input.areaId,
        sede_id: input.sedeId,
        owner_id: input.ownerId,
        updated_by_id: input.actorId,
        updated_at: () => 'now()',
      })
      .where('(id_folder = :rootFolderId OR root_folder_id = :rootFolderId)', {
        rootFolderId: input.rootFolderId,
      })
      .andWhere('deleted_at IS NULL')
      .execute();
  }

  async moveSubtree(input: FolderMoveMutation): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `update ${DB_SCHEMA}.document_folders
            set parent_id = $1,
                root_folder_id = $2,
                updated_by_id = $3,
                updated_at = now()
          where id_folder = $4
            and deleted_at is null`,
        [
          input.targetId,
          input.applyTargetRootPrivacy
            ? input.targetRootFolderId
            : input.currentRootFolderId,
          input.actorId,
          input.folderId,
        ],
      );

      if (input.applyTargetRootPrivacy) {
        await manager.query(
          `update ${DB_SCHEMA}.document_folders
              set root_folder_id = $1,
                  privacy_level = $2,
                  area_id = $3,
                  sede_id = $4,
                  owner_id = $5,
                  updated_by_id = $6,
                  updated_at = now()
            where id_folder = any($7::uuid[])
              and deleted_at is null`,
          [
            input.targetRootFolderId,
            input.targetRootPrivacyLevel,
            input.targetRootAreaId,
            input.targetRootSedeId,
            input.targetRootOwnerId,
            input.actorId,
            input.subtreeIds,
          ],
        );
      }
    });
  }

  async restoreBatch(input: FolderBatchRestore): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        DocumentFolderEntity,
        { id_folder: input.folderId },
        { name: input.name },
      );

      await manager.query(
        `update ${DB_SCHEMA}.document_folders
            set deleted_at = null,
                deleted_by_id = null,
                deleted_by_name = null,
                deleted_batch_id = null,
                updated_by_id = $1,
                updated_at = now()
          where deleted_batch_id = $2
            and deleted_at is not null`,
        [input.actorId, input.batchId],
      );

      await manager.query(
        `update ${DB_SCHEMA}.documents
            set deleted_at = null,
                deleted_by_id = null,
                deleted_by_name = null,
                deleted_batch_id = null,
                updated_by_id = $1,
                updated_at = now()
          where deleted_batch_id = $2
            and deleted_at is not null`,
        [input.actorId, input.batchId],
      );
    });
  }
}
