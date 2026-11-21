import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { DocumentEntity } from '../entities/document.entity';
import type { IDocumentRepository } from '../repository/document-repository.interface';
import { QueryDocumentDto } from '../dtos/query-document.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class DocumentTypeormRepository implements IDocumentRepository {
  constructor(
    @InjectRepository(DocumentEntity)
    private readonly repo: Repository<DocumentEntity>,
  ) {}

  async save(document: DocumentEntity): Promise<DocumentEntity> {
    return this.repo.save(document);
  }

  create(partial: Partial<DocumentEntity>): DocumentEntity {
    return this.repo.create(partial);
  }

  async findByIdWithRelations(
    id: string,
    includeDeleted = false,
  ): Promise<DocumentEntity | null> {
    return this.repo.findOne({
      where: {
        id_document: id,
        ...(includeDeleted ? {} : { deleted_at: IsNull() }),
      },
      relations: { folder: true, uploadedBy: true },
    });
  }

  async findDeletedByIdWithFolder(id: string): Promise<DocumentEntity | null> {
    return this.repo.findOne({
      where: { id_document: id, deleted_at: Not(IsNull()) },
      relations: { folder: true },
    });
  }

  async findWithPagination(
    query: QueryDocumentDto,
    folderIds: string[],
  ): Promise<PaginatedResult<DocumentEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 30;

    if (folderIds.length === 0) {
      return {
        data: [],
        meta: { page, limit, total: 0, totalPages: 0 },
      };
    }

    const qb = this.repo
      .createQueryBuilder('document')
      .innerJoinAndSelect('document.folder', 'folder')
      .leftJoinAndSelect('document.uploadedBy', 'uploadedBy')
      .where('document.deleted_at IS NULL')
      .andWhere('folder.deleted_at IS NULL')
      .andWhere('document.folder_id IN (:...folderIds)', { folderIds });

    if (query.q) {
      const escaped = query.q.replace(/[\\%_]/g, '\\$&');
      qb.andWhere("document.file_name ILIKE :q ESCAPE '\\'", {
        q: `%${escaped}%`,
      });
    }

    const order = (
      query.order ?? (query.sort === 'name' ? 'asc' : 'desc')
    ).toUpperCase() as 'ASC' | 'DESC';

    if (query.sort === 'name') {
      qb.orderBy('lower(document.file_name)', order);
    } else {
      qb.orderBy('document.created_at', order);
    }

    qb.skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findDeletedWithFolder(): Promise<DocumentEntity[]> {
    return this.repo.find({
      where: { deleted_at: Not(IsNull()) },
      relations: { folder: true },
      order: { deleted_at: 'DESC' },
    });
  }

  async countByFolderId(folderId: string): Promise<number> {
    return this.repo.count({
      where: { folder_id: folderId, deleted_at: IsNull() },
    });
  }

  async countByFolderIds(folderIds: string[]): Promise<number> {
    if (folderIds.length === 0) {
      return 0;
    }
    return this.repo.count({
      where: { folder_id: In(folderIds), deleted_at: IsNull() },
    });
  }

  async countByFolderIdsGrouped(
    folderIds: string[],
  ): Promise<Map<string, number>> {
    if (folderIds.length === 0) {
      return new Map();
    }

    const counts = await this.repo
      .createQueryBuilder('document')
      .select('document.folder_id', 'folder_id')
      .addSelect('COUNT(*)', 'count')
      .where('document.deleted_at IS NULL')
      .andWhere('document.folder_id IN (:...folderIds)', { folderIds })
      .groupBy('document.folder_id')
      .getRawMany<{ folder_id: string; count: string }>();

    return new Map(counts.map((row) => [row.folder_id, Number(row.count)]));
  }

  async countByBatch(batchId: string): Promise<number> {
    return this.repo.count({
      where: { deleted_batch_id: batchId, deleted_at: Not(IsNull()) },
    });
  }
}
