import { InjectionToken } from '@nestjs/common';
import { MobilityLocationEntity } from '../entities/mobility-location.entity';

export const MOBILITY_LOCATION_REPOSITORY =
  'MOBILITY_LOCATION_REPOSITORY' as InjectionToken;

export interface IMobilityLocationRepository {
  create(partial: Partial<MobilityLocationEntity>): MobilityLocationEntity;
  save(location: MobilityLocationEntity): Promise<MobilityLocationEntity>;
  findById(id: string): Promise<MobilityLocationEntity | null>;
  findAll(includeInactive: boolean): Promise<MobilityLocationEntity[]>;
  existsByName(name: string, excludeId?: string): Promise<boolean>;
}
