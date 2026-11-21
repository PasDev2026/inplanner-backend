import { InjectionToken } from '@nestjs/common';
import { UserEntity } from '../../users/entities/user.entity';

export const DOCUMENT_USER_REPOSITORY =
  'DOCUMENT_USER_REPOSITORY' as InjectionToken;

export interface IDocumentUserRepository {
  findByIdWithArea(id: string): Promise<UserEntity | null>;

  findActiveById(id: string): Promise<UserEntity | null>;

  findActiveByIds(ids: string[]): Promise<UserEntity[]>;

  searchActive(
    search: string | undefined,
    limit: number,
  ): Promise<UserEntity[]>;
}
