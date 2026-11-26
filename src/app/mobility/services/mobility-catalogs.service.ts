import { Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { CreateMobilityCompanyUseCase } from '../use-cases/companies/create-mobility-company.use-case';
import { FindMobilityCompaniesUseCase } from '../use-cases/companies/find-mobility-companies.use-case';
import { LookupRucUseCase } from '../use-cases/companies/lookup-ruc.use-case';
import { UpdateMobilityCompanyUseCase } from '../use-cases/companies/update-mobility-company.use-case';
import { CreateMobilityLocationUseCase } from '../use-cases/locations/create-mobility-location.use-case';
import { FindMobilityLocationsUseCase } from '../use-cases/locations/find-mobility-locations.use-case';
import { UpdateMobilityLocationUseCase } from '../use-cases/locations/update-mobility-location.use-case';
import type {
  CreateMobilityCompanyDto,
  CreateMobilityLocationDto,
  UpdateMobilityCompanyDto,
  UpdateMobilityLocationDto,
} from '../dtos/catalogs.dto';
import type {
  MobilityCompanySummary,
  MobilityLocationSummary,
  RucLookupResponse,
} from '../types/mobility-response.types';
import { EventsService } from '../../../modules/events/events.service';

@Injectable()
export class MobilityCatalogsService {
  constructor(
    private readonly findCompaniesUseCase: FindMobilityCompaniesUseCase,
    private readonly createCompanyUseCase: CreateMobilityCompanyUseCase,
    private readonly updateCompanyUseCase: UpdateMobilityCompanyUseCase,
    private readonly lookupRucUseCase: LookupRucUseCase,
    private readonly findLocationsUseCase: FindMobilityLocationsUseCase,
    private readonly createLocationUseCase: CreateMobilityLocationUseCase,
    private readonly updateLocationUseCase: UpdateMobilityLocationUseCase,
    private readonly events: EventsService,
  ) {}

  findCompanies(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<MobilityCompanySummary[]> {
    return this.findCompaniesUseCase.execute(includeInactive, jwt);
  }

  async createCompany(
    dto: CreateMobilityCompanyDto,
    jwt: JwtPayload,
  ): Promise<MobilityCompanySummary> {
    const company = await this.createCompanyUseCase.execute(dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'COMPANIES',
      action: 'CREATED',
    });
    return company;
  }

  async updateCompany(
    id: string,
    dto: UpdateMobilityCompanyDto,
    jwt: JwtPayload,
  ): Promise<MobilityCompanySummary> {
    const company = await this.updateCompanyUseCase.execute(id, dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'COMPANIES',
      action: 'UPDATED',
    });
    return company;
  }

  lookupRuc(
    ruc: string,
    bearerToken: string,
    jwt: JwtPayload,
  ): Promise<RucLookupResponse> {
    return this.lookupRucUseCase.execute(ruc, bearerToken, jwt);
  }

  findLocations(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<MobilityLocationSummary[]> {
    return this.findLocationsUseCase.execute(includeInactive, jwt);
  }

  async createLocation(
    dto: CreateMobilityLocationDto,
    jwt: JwtPayload,
  ): Promise<MobilityLocationSummary> {
    const location = await this.createLocationUseCase.execute(dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'LOCATIONS',
      action: 'CREATED',
    });
    return location;
  }

  async updateLocation(
    id: string,
    dto: UpdateMobilityLocationDto,
    jwt: JwtPayload,
  ): Promise<MobilityLocationSummary> {
    const location = await this.updateLocationUseCase.execute(id, dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'LOCATIONS',
      action: 'UPDATED',
    });
    return location;
  }
}
