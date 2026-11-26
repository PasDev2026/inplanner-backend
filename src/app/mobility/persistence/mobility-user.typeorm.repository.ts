import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { MobilityUserRoleEntity } from '../entities/mobility-user-role.entity';
import { MobilityRole } from '../domain/mobility.enums';
import { QueryMobilityUserDto } from '../dtos/mobility-user.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';
import type { IMobilityUserRepository } from '../repository/mobility-user-repository.interface';

@Injectable()
export class MobilityUserTypeormRepository implements IMobilityUserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(MobilityUserRoleEntity)
    private readonly roleRepo: Repository<MobilityUserRoleEntity>,
  ) {}

  findById(id: string): Promise<UserEntity | null> {
    return this.userRepo.findOne({ where: { id_user: id } });
  }

  findByIdWithMobility(id: string): Promise<UserEntity | null> {
    return this.userRepo.findOne({
      where: { id_user: id },
      relations: { jefe: true, company: true, area: true },
    });
  }

  async findWithMobilityPagination(
    query: QueryMobilityUserDto,
  ): Promise<PaginatedResult<UserEntity>> {
    const qb = this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.jefe', 'jefe')
      .leftJoinAndSelect('user.company', 'company');

    if (query.search?.trim()) {
      qb.andWhere(
        `(user.name ILIKE :search
          OR user.apellido_paterno ILIKE :search
          OR user.apellido_materno ILIKE :search
          OR user.numero_documento ILIKE :search
          OR user.email ILIKE :search)`,
        { search: `%${query.search.trim()}%` },
      );
    }

    qb.orderBy('user.name', 'ASC')
      .addOrderBy('user.apellido_paterno', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findRoles(userId: string): Promise<MobilityRole[]> {
    const roles = await this.roleRepo.find({
      where: { user_id: userId },
      select: { rol: true },
    });
    return roles.map((role) => role.rol);
  }

  async findRolesByUserIds(
    userIds: string[],
  ): Promise<Map<string, MobilityRole[]>> {
    const map = new Map<string, MobilityRole[]>();
    if (!userIds.length) return map;

    const roles = await this.roleRepo.find({
      where: { user_id: In(userIds) },
      select: { user_id: true, rol: true },
    });

    for (const role of roles) {
      const current = map.get(role.user_id) ?? [];
      current.push(role.rol);
      map.set(role.user_id, current);
    }

    return map;
  }

  async hasRole(userId: string, role: MobilityRole): Promise<boolean> {
    const count = await this.roleRepo.count({
      where: { user_id: userId, rol: role },
    });
    return count > 0;
  }

  countActiveReports(userId: string): Promise<number> {
    return this.userRepo.count({
      where: { jefe_id: userId, estado: true },
    });
  }
}
