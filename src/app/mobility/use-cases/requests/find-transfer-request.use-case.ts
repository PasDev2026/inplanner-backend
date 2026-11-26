import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../../../common/helpers/user-auth.helper';
import { buildTransferAbilities } from '../../domain/transfer-abilities.policy';
import { toTransferDetail } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../../repository/transfer-request-repository.interface';
import type { TransferRequestDetail } from '../../types/mobility-response.types';

@Injectable()
export class FindTransferRequestUseCase {
  constructor(
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(id: string, jwt: JwtPayload): Promise<TransferRequestDetail> {
    const request = await this.requestRepo.findByIdWithRelations(id);
    if (!request) {
      throw new NotFoundException('Solicitud de traslado no encontrada');
    }

    const canAccess = await this.access.canAccessRequest(request, jwt);
    if (!canAccess) {
      throw new NotFoundException('Solicitud de traslado no encontrada');
    }

    const superAdmin = isSuperAdmin(jwt);
    const finance = superAdmin || (await this.access.isFinance(jwt.sub));
    const viewer = { userId: jwt.sub, superAdmin, finance };

    return toTransferDetail(request, buildTransferAbilities(request, viewer));
  }
}
