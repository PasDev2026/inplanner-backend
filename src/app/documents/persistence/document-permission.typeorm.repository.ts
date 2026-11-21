import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { DocumentPermissionEntity } from '../entities/document-permission.entity';
import { UserEntity } from '../../users/entities/user.entity';
import type {
  EffectivePermissionRecord,
  IDocumentPermissionRepository,
} from '../repository/document-permission-repository.interface';
import { QueryPermissionDto } from '../dtos/query-permission.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class DocumentPermissionTypeormRepository implements IDocumentPermissionRepository {
  constructor(
    @InjectRepository(DocumentPermissionEntity)
    private readonly repo: Repository<DocumentPermissionEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async findByUserId(userId: string): Promise<DocumentPermissionEntity | null> {
    return this.repo.findOne({ where: { user_id: userId } });
  }

  async findByIdWithRelations(
    id: string,
  ): Promise<DocumentPermissionEntity | null> {
    return this.repo.findOne({
      where: { id_permission: id },
      relations: { user: true, granted_by: true },
    });
  }

  async findWithPagination(
    query: QueryPermissionDto,
  ): Promise<PaginatedResult<DocumentPermissionEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.repo
      .createQueryBuilder('permission')
      .leftJoinAndSelect('permission.user', 'user')
      .leftJoinAndSelect('user.area', 'area')
      .leftJoinAndSelect('permission.granted_by', 'grantedBy');

    if (query.permission) {
      qb.andWhere('permission.permission = :permission', {
        permission: query.permission,
      });
    }

    this.applySearch(qb, query.search);

    qb.orderBy('user.name', 'ASC')
      .addOrderBy('user.apellido_paterno', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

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

  async findEffectiveWithPagination(
    query: QueryPermissionDto,
  ): Promise<PaginatedResult<EffectivePermissionRecord>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.userRepo
      .createQueryBuilder('user')
      .leftJoin(
        DocumentPermissionEntity,
        'permission',
        'permission.user_id = user.id_user',
      )
      .where('user.estado = true');

    if (query.permission === 'VIEWER') {
      qb.andWhere(
        '(permission.permission = :permission OR permission.permission IS NULL)',
        { permission: query.permission },
      );
    } else if (query.permission) {
      qb.andWhere('permission.permission = :permission', {
        permission: query.permission,
      });
    }

    this.applySearch(qb, query.search, 'user');

    qb.orderBy('user.name', 'ASC')
      .addOrderBy('user.apellido_paterno', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [users, total] = await qb.getManyAndCount();
    const userIds = users.map((user) => user.id_user);

    const permissions =
      userIds.length > 0
        ? await this.repo.find({
            where: { user_id: In(userIds) },
            relations: { granted_by: true },
          })
        : [];

    const permissionByUser = new Map(
      permissions.map((permission) => [permission.user_id, permission]),
    );

    return {
      data: users.map((user) => ({
        user,
        permission: permissionByUser.get(user.id_user) ?? null,
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async save(
    permission: DocumentPermissionEntity,
  ): Promise<DocumentPermissionEntity> {
    return this.repo.save(permission);
  }

  create(partial: Partial<DocumentPermissionEntity>): DocumentPermissionEntity {
    return this.repo.create(partial);
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repo.delete({ user_id: userId });
  }

  private applySearch(
    qb: {
      andWhere: (
        sql: string | Brackets,
        parameters?: Record<string, unknown>,
      ) => unknown;
    },
    search?: string,
    alias = 'user',
  ): void {
    if (!search) {
      return;
    }

    qb.andWhere(
      new Brackets((where) => {
        where
          .where(`${alias}.name ILIKE :search`, {
            search: `%${search}%`,
          })
          .orWhere(`${alias}.apellido_paterno ILIKE :search`, {
            search: `%${search}%`,
          })
          .orWhere(`${alias}.apellido_materno ILIKE :search`, {
            search: `%${search}%`,
          })
          .orWhere(`${alias}.email ILIKE :search`, {
            search: `%${search}%`,
          })
          .orWhere(`${alias}.numero_documento ILIKE :search`, {
            search: `%${search}%`,
          });
      }),
    );
  }
}
