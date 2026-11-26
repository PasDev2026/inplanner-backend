import { Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { toMobilityUserAdminResponse } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_USER_REPOSITORY,
  type IMobilityUserRepository,
} from '../../repository/mobility-user-repository.interface';
import type { QueryMobilityUserDto } from '../../dtos/mobility-user.dto';
import type {
  MobilityUserAdminResponse,
  PaginatedResponse,
} from '../../types/mobility-response.types';

@Injectable()
export class FindMobilityUsersUseCase {
  constructor(
    @Inject(MOBILITY_USER_REPOSITORY)
    private readonly userRepo: IMobilityUserRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    query: QueryMobilityUserDto,
    jwt: JwtPayload,
  ): Promise<PaginatedResponse<MobilityUserAdminResponse>> {
    this.access.assertSuperAdmin(jwt);

    const result = await this.userRepo.findWithMobilityPagination(query);
    const rolesByUser = await this.userRepo.findRolesByUserIds(
      result.data.map((user) => user.id_user),
    );

    return {
      data: result.data.map((user) =>
        toMobilityUserAdminResponse(user, rolesByUser.get(user.id_user) ?? []),
      ),
      meta: result.meta,
    };
  }
}
