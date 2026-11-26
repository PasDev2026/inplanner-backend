import { InjectionToken } from '@nestjs/common';
import { UserEntity } from '../../users/entities/user.entity';
import { MobilityRole } from '../domain/mobility.enums';
import { QueryMobilityUserDto } from '../dtos/mobility-user.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';

export const MOBILITY_USER_REPOSITORY =
  'MOBILITY_USER_REPOSITORY' as InjectionToken;

export interface IMobilityUserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByIdWithMobility(id: string): Promise<UserEntity | null>;
  findWithMobilityPagination(
    query: QueryMobilityUserDto,
  ): Promise<PaginatedResult<UserEntity>>;
  findRoles(userId: string): Promise<MobilityRole[]>;
  findRolesByUserIds(userIds: string[]): Promise<Map<string, MobilityRole[]>>;
  hasRole(userId: string, role: MobilityRole): Promise<boolean>;
  countActiveReports(userId: string): Promise<number>;
}
