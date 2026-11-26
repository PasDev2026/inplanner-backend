import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../../common/helpers/user-auth.helper';
import { MobilityRole, TransferStatus } from '../domain/mobility.enums';
import {
  MOBILITY_USER_REPOSITORY,
  type IMobilityUserRepository,
} from '../repository/mobility-user-repository.interface';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../repository/transfer-request-repository.interface';
import type { TransferRequestEntity } from '../entities/transfer-request.entity';

@Injectable()
export class MobilityAccessService {
  constructor(
    @Inject(MOBILITY_USER_REPOSITORY)
    private readonly userRepo: IMobilityUserRepository,
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
  ) {}

  isFinance(userId: string): Promise<boolean> {
    return this.userRepo.hasRole(userId, MobilityRole.FINANZAS);
  }

  async isSupervisorOf(userId: string): Promise<boolean> {
    return (await this.userRepo.countActiveReports(userId)) > 0;
  }

  async assertFinance(jwt: JwtPayload): Promise<void> {
    if (isSuperAdmin(jwt)) return;
    if (await this.isFinance(jwt.sub)) return;
    throw new ForbiddenException(
      'Solo Finanzas o Controller pueden realizar esta acción',
    );
  }

  assertSuperAdmin(jwt: JwtPayload): void {
    if (isSuperAdmin(jwt)) return;
    throw new ForbiddenException(
      'Solo el superadministrador puede administrar catálogos y asignaciones del módulo de movilidad',
    );
  }

  async canAccessRequest(
    request: TransferRequestEntity,
    jwt: JwtPayload,
  ): Promise<boolean> {
    if (isSuperAdmin(jwt)) return true;
    if (request.requester_id === jwt.sub) return true;
    if (request.supervisor_id === jwt.sub) return true;

    if (await this.isFinance(jwt.sub)) {
      return this.canFinanceSee(request);
    }

    return false;
  }

  async canFinanceSee(request: TransferRequestEntity): Promise<boolean> {
    if (request.status === TransferStatus.PENDIENTE_JEFATURA) return false;

    if (request.status === TransferStatus.RECHAZADO) {
      return this.requestRepo.existsFinanceRejection(request.id_request);
    }

    return true;
  }
}
