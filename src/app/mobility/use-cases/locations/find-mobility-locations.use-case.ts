import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { toMobilityLocationSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_LOCATION_REPOSITORY,
  type IMobilityLocationRepository,
} from '../../repository/mobility-location-repository.interface';
import type { MobilityLocationSummary } from '../../types/mobility-response.types';

@Injectable()
export class FindMobilityLocationsUseCase {
  constructor(
    @Inject(MOBILITY_LOCATION_REPOSITORY)
    private readonly locationRepo: IMobilityLocationRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<MobilityLocationSummary[]> {
    if (includeInactive) {
      this.access.assertSuperAdmin(jwt);
    }

    const locations = await this.locationRepo.findAll(includeInactive);
    return locations.map(toMobilityLocationSummary);
  }
}
