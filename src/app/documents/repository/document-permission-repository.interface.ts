import { InjectionToken } from '@nestjs/common';
import { DocumentPermissionEntity } from '../entities/document-permission.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { QueryPermissionDto } from '../dtos/query-permission.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';

export const DOCUMENT_PERMISSION_REPOSITORY =
  'DOCUMENT_PERMISSION_REPOSITORY' as InjectionToken;

export interface EffectivePermissionRecord {
  user: UserEntity;
  permission: DocumentPermissionEntity | null;
}

export interface IDocumentPermissionRepository {
  create(partial: Partial<DocumentPermissionEntity>): DocumentPermissionEntity;

  findByUserId(userId: string): Promise<DocumentPermissionEntity | null>;

  findByIdWithRelations(id: string): Promise<DocumentPermissionEntity | null>;

  findWithPagination(
    query: QueryPermissionDto,
  ): Promise<PaginatedResult<DocumentPermissionEntity>>;

  findEffectiveWithPagination(
    query: QueryPermissionDto,
  ): Promise<PaginatedResult<EffectivePermissionRecord>>;

  save(permission: DocumentPermissionEntity): Promise<DocumentPermissionEntity>;

  deleteByUserId(userId: string): Promise<void>;
}
