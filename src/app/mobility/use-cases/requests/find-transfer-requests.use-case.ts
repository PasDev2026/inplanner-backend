import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../../../common/helpers/user-auth.helper';
import { buildTransferAbilities } from '../../domain/transfer-abilities.policy';
import { toTransferListItem } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../../repository/transfer-request-repository.interface';
import type { QueryTransferRequestDto } from '../../dtos/transfer-request.dto';
import type {
  PaginatedResponse,
  TransferRequestListItem,
} from '../../types/mobility-response.types';

@Injectable()
export class FindTransferRequestsUseCase {
  constructor(
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    query: QueryTransferRequestDto,
    jwt: JwtPayload,
  ): Promise<PaginatedResponse<TransferRequestListItem>> {
    const scope = query.scope ?? 'mine';
    const superAdmin = isSuperAdmin(jwt);
    const finance = superAdmin || (await this.access.isFinance(jwt.sub));

    if (scope === 'approvals' && !superAdmin) {
      const isSupervisor = await this.access.isSupervisorOf(jwt.sub);
      if (!isSupervisor) {
        throw new ForbiddenException(
          'No tienes colaboradores a cargo para aprobar solicitudes',
        );
      }
    }

    if (scope === 'finance' && !finance) {
      throw new ForbiddenException(
        'Solo Finanzas o Controller pueden ver esta bandeja',
      );
    }

    if (scope === 'all' && !superAdmin) {
      throw new ForbiddenException(
        'Solo el superadministrador puede ver todas las solicitudes',
      );
    }

    const result = await this.requestRepo.findWithPagination(query, jwt.sub);
    const viewer = { userId: jwt.sub, superAdmin, finance };

    return {
      data: result.data.map((request) =>
        toTransferListItem(request, buildTransferAbilities(request, viewer)),
      ),
      meta: result.meta,
    };
  }
}
