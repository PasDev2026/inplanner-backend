import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MobilityCompanyEntity } from '../entities/mobility-company.entity';
import type { IMobilityCompanyRepository } from '../repository/mobility-company-repository.interface';

@Injectable()
export class MobilityCompanyTypeormRepository implements IMobilityCompanyRepository {
  constructor(
    @InjectRepository(MobilityCompanyEntity)
    private readonly repo: Repository<MobilityCompanyEntity>,
  ) {}

  create(partial: Partial<MobilityCompanyEntity>): MobilityCompanyEntity {
    return this.repo.create(partial);
  }

  save(company: MobilityCompanyEntity): Promise<MobilityCompanyEntity> {
    return this.repo.save(company);
  }

  findById(id: string): Promise<MobilityCompanyEntity | null> {
    return this.repo.findOne({ where: { id_company: id } });
  }

  findAll(includeInactive: boolean): Promise<MobilityCompanyEntity[]> {
    return this.repo.find({
      where: includeInactive ? {} : { activo: true },
      order: { nombre: 'ASC' },
    });
  }

  async existsByName(name: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('company')
      .where('lower(company.nombre) = lower(:name)', { name });

    if (excludeId) {
      qb.andWhere('company.id_company <> :excludeId', { excludeId });
    }

    return qb.getExists();
  }

  async existsByRuc(ruc: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('company')
      .where('company.ruc = :ruc', { ruc });

    if (excludeId) {
      qb.andWhere('company.id_company <> :excludeId', { excludeId });
    }

    return qb.getExists();
  }
}
