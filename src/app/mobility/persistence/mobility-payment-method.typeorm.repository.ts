import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MobilityPaymentMethodEntity } from '../entities/mobility-payment-method.entity';
import type { IMobilityPaymentMethodRepository } from '../repository/mobility-payment-method-repository.interface';

@Injectable()
export class MobilityPaymentMethodTypeormRepository implements IMobilityPaymentMethodRepository {
  constructor(
    @InjectRepository(MobilityPaymentMethodEntity)
    private readonly repo: Repository<MobilityPaymentMethodEntity>,
  ) {}

  create(
    partial: Partial<MobilityPaymentMethodEntity>,
  ): MobilityPaymentMethodEntity {
    return this.repo.create(partial);
  }

  save(
    method: MobilityPaymentMethodEntity,
  ): Promise<MobilityPaymentMethodEntity> {
    return this.repo.save(method);
  }

  findById(id: string): Promise<MobilityPaymentMethodEntity | null> {
    return this.repo.findOne({ where: { id_method: id } });
  }

  findByCodigo(codigo: string): Promise<MobilityPaymentMethodEntity | null> {
    return this.repo.findOne({ where: { codigo } });
  }

  findAll(includeInactive: boolean): Promise<MobilityPaymentMethodEntity[]> {
    return this.repo.find({
      where: includeInactive ? {} : { activo: true },
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  async existsByCodigo(codigo: string, excludeId?: string): Promise<boolean> {
    const qb = this.repo
      .createQueryBuilder('method')
      .where('lower(method.codigo) = lower(:codigo)', { codigo });

    if (excludeId) {
      qb.andWhere('method.id_method <> :excludeId', { excludeId });
    }

    return qb.getExists();
  }
}
