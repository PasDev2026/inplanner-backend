import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import type { IDocumentUserRepository } from '../repository/document-user-repository.interface';

@Injectable()
export class DocumentUserTypeormRepository implements IDocumentUserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
  ) {}

  async findByIdWithArea(id: string): Promise<UserEntity | null> {
    return this.repo.findOne({
      where: { id_user: id },
      relations: { area: true },
    });
  }

  async findActiveById(id: string): Promise<UserEntity | null> {
    return this.repo.findOne({
      where: { id_user: id, estado: true },
    });
  }

  async findActiveByIds(ids: string[]): Promise<UserEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.repo.find({
      select: { id_user: true },
      where: { id_user: In(ids), estado: true },
    });
  }

  async searchActive(
    search: string | undefined,
    limit: number,
  ): Promise<UserEntity[]> {
    const qb = this.repo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.area', 'area')
      .where('user.estado = true');

    if (search) {
      qb.andWhere(
        new Brackets((where) => {
          where
            .where('user.name ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('user.apellido_paterno ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('user.apellido_materno ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('user.email ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('user.numero_documento ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
    }

    return qb
      .orderBy('user.name', 'ASC')
      .addOrderBy('user.apellido_paterno', 'ASC')
      .take(limit)
      .getMany();
  }
}
