import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { toMobilityCompanySummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_COMPANY_REPOSITORY,
  type IMobilityCompanyRepository,
} from '../../repository/mobility-company-repository.interface';
import type { MobilityCompanySummary } from '../../types/mobility-response.types';

@Injectable()
export class FindMobilityCompaniesUseCase {
  constructor(
    @Inject(MOBILITY_COMPANY_REPOSITORY)
    private readonly companyRepo: IMobilityCompanyRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<MobilityCompanySummary[]> {
    if (includeInactive) {
      this.access.assertSuperAdmin(jwt);
    }

    const companies = await this.companyRepo.findAll(includeInactive);
    return companies.map(toMobilityCompanySummary);
  }
}
