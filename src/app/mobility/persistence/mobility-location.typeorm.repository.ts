import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MobilityLocationEntity } from '../entities/mobility-location.entity';
import type { IMobilityLocationRepository } from '../repository/mobility-location-repository.interface';

@Injectable()
export class MobilityLocationTypeormRepository implements IMobilityLocationRepository {
  constructor(
    @InjectRepository(MobilityLocationEntity)
    private readonly repo: Repository<MobilityLocationEntity>,
  ) {}

  create(partial: Partial<MobilityLocationEntity>): MobilityLocationEntity {
    return this.repo.create(partial);
  }

  save(location: MobilityLocationEntity): Promise<MobilityLocationEntity> {
    return this.repo.save(location);
  }

  findById(id: string): Promise<MobilityLocationEntity | null> {
    return this.repo.findOne({ where: { id_location: id } });
  }

  findAll(includeInactive: boolean): Promise<MobilityLocationEntity[]> {
    return this.repo.find({
      where: includeInactive ? {} : { activo: true },
      order: { nombre: 'ASC' },
    });
  }

  async existsByName(name: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('location')
      .where('lower(location.nombre) = lower(:name)', { name });

    if (excludeId) {
      qb.andWhere('location.id_location <> :excludeId', { excludeId });
    }

    return qb.getExists();
  }
}
