import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MobilityPaymentSourceEntity } from '../entities/mobility-payment-source.entity';
import type { IMobilityPaymentSourceRepository } from '../repository/mobility-payment-source-repository.interface';

@Injectable()
export class MobilityPaymentSourceTypeormRepository implements IMobilityPaymentSourceRepository {
  constructor(
    @InjectRepository(MobilityPaymentSourceEntity)
    private readonly repo: Repository<MobilityPaymentSourceEntity>,
  ) {}

  create(
    partial: Partial<MobilityPaymentSourceEntity>,
  ): MobilityPaymentSourceEntity {
    return this.repo.create(partial);
  }

  save(
    source: MobilityPaymentSourceEntity,
  ): Promise<MobilityPaymentSourceEntity> {
    return this.repo.save(source);
  }

  findById(id: string): Promise<MobilityPaymentSourceEntity | null> {
    return this.repo.findOne({ where: { id_source: id } });
  }

  findByCodigo(codigo: string): Promise<MobilityPaymentSourceEntity | null> {
    return this.repo.findOne({ where: { codigo } });
  }

  findAll(includeInactive: boolean): Promise<MobilityPaymentSourceEntity[]> {
    return this.repo.find({
      where: includeInactive ? {} : { activo: true },
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  async existsByCodigo(codigo: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('source')
      .where('lower(source.codigo) = lower(:codigo)', { codigo });

    if (excludeId) {
      qb.andWhere('source.id_source <> :excludeId', { excludeId });
    }

    return qb.getExists();
  }
}
