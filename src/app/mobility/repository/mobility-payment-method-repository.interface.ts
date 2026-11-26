import { InjectionToken } from '@nestjs/common';
import { MobilityPaymentMethodEntity } from '../entities/mobility-payment-method.entity';

export const MOBILITY_PAYMENT_METHOD_REPOSITORY =
  'MOBILITY_PAYMENT_METHOD_REPOSITORY' as InjectionToken;

export interface IMobilityPaymentMethodRepository {
  create(
    partial: Partial<MobilityPaymentMethodEntity>,
  ): MobilityPaymentMethodEntity;
  save(
    method: MobilityPaymentMethodEntity,
  ): Promise<MobilityPaymentMethodEntity>;
  findById(id: string): Promise<MobilityPaymentMethodEntity | null>;
  findByCodigo(codigo: string): Promise<MobilityPaymentMethodEntity | null>;
  findAll(includeInactive: boolean): Promise<MobilityPaymentMethodEntity[]>;
  existsByCodigo(codigo: string, excludeId?: string): Promise<boolean>;
}
