import { Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { AssignMobilityUserUseCase } from '../use-cases/admin/assign-mobility-user.use-case';
import { FindMobilityUsersUseCase } from '../use-cases/admin/find-mobility-users.use-case';
import type {
  AssignMobilityUserDto,
  QueryMobilityUserDto,
} from '../dtos/mobility-user.dto';
import type {
  MobilityUserAdminResponse,
  PaginatedResponse,
} from '../types/mobility-response.types';
import { EventsService } from '../../../modules/events/events.service';

@Injectable()
export class MobilityAdminService {
  constructor(
    private readonly findUsersUseCase: FindMobilityUsersUseCase,
    private readonly assignUserUseCase: AssignMobilityUserUseCase,
    private readonly events: EventsService,
  ) {}

  findUsers(
    query: QueryMobilityUserDto,
    jwt: JwtPayload,
  ): Promise<PaginatedResponse<MobilityUserAdminResponse>> {
    return this.findUsersUseCase.execute(query, jwt);
  }

  async assignUser(
    id: string,
    dto: AssignMobilityUserDto,
    jwt: JwtPayload,
  ): Promise<MobilityUserAdminResponse> {
    const user = await this.assignUserUseCase.execute(id, dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'USERS',
      action: 'ASSIGNED',
    });
    return user;
  }
}
