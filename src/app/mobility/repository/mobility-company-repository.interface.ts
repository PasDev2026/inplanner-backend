import { InjectionToken } from '@nestjs/common';
import { MobilityCompanyEntity } from '../entities/mobility-company.entity';

export const MOBILITY_COMPANY_REPOSITORY =
  'MOBILITY_COMPANY_REPOSITORY' as InjectionToken;

export interface IMobilityCompanyRepository {
  create(partial: Partial<MobilityCompanyEntity>): MobilityCompanyEntity;
  save(company: MobilityCompanyEntity): Promise<MobilityCompanyEntity>;
  findById(id: string): Promise<MobilityCompanyEntity | null>;
  findAll(includeInactive: boolean): Promise<MobilityCompanyEntity[]>;
  existsByName(name: string, excludeId?: string): Promise<boolean>;
  existsByRuc(ruc: string, excludeId?: string): Promise<boolean>;
}
