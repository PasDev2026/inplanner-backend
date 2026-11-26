import { InjectionToken } from '@nestjs/common';
import { MobilityPaymentSourceEntity } from '../entities/mobility-payment-source.entity';

export const MOBILITY_PAYMENT_SOURCE_REPOSITORY =
  'MOBILITY_PAYMENT_SOURCE_REPOSITORY' as InjectionToken;

export interface IMobilityPaymentSourceRepository {
  create(
    partial: Partial<MobilityPaymentSourceEntity>,
  ): MobilityPaymentSourceEntity;
  save(
    source: MobilityPaymentSourceEntity,
  ): Promise<MobilityPaymentSourceEntity>;
  findById(id: string): Promise<MobilityPaymentSourceEntity | null>;
  findByCodigo(codigo: string): Promise<MobilityPaymentSourceEntity | null>;
  findAll(includeInactive: boolean): Promise<MobilityPaymentSourceEntity[]>;
  existsByCodigo(codigo: string, excludeId?: string): Promise<boolean>;
}
