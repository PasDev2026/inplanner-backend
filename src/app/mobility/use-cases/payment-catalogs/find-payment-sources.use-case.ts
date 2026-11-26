import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { toPaymentSourceSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_PAYMENT_SOURCE_REPOSITORY,
  type IMobilityPaymentSourceRepository,
} from '../../repository/mobility-payment-source-repository.interface';
import type { PaymentSourceSummary } from '../../types/mobility-response.types';

@Injectable()
export class FindPaymentSourcesUseCase {
  constructor(
    @Inject(MOBILITY_PAYMENT_SOURCE_REPOSITORY)
    private readonly sourceRepo: IMobilityPaymentSourceRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<PaymentSourceSummary[]> {
    if (includeInactive) {
      this.access.assertSuperAdmin(jwt);
    }

    const sources = await this.sourceRepo.findAll(includeInactive);
    return sources.map(toPaymentSourceSummary);
  }
}
