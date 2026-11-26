import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { toPaymentMethodSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_PAYMENT_METHOD_REPOSITORY,
  type IMobilityPaymentMethodRepository,
} from '../../repository/mobility-payment-method-repository.interface';
import type { PaymentMethodSummary } from '../../types/mobility-response.types';

@Injectable()
export class FindPaymentMethodsUseCase {
  constructor(
    @Inject(MOBILITY_PAYMENT_METHOD_REPOSITORY)
    private readonly methodRepo: IMobilityPaymentMethodRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<PaymentMethodSummary[]> {
    if (includeInactive) {
      this.access.assertSuperAdmin(jwt);
    }

    const methods = await this.methodRepo.findAll(includeInactive);
    return methods.map(toPaymentMethodSummary);
  }
}
