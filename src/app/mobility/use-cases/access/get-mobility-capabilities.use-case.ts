import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../../../common/helpers/user-auth.helper';
import { MobilityRole } from '../../domain/mobility.enums';
import { getMobilityCreationBlockReason } from '../../domain/mobility-creation.policy';
import {
  toMobilityCompanySummary,
  toMobilityLocationSummary,
  toMobilityUserSummary,
} from '../../mappers/mobility.mapper';
import {
  MOBILITY_LOCATION_REPOSITORY,
  type IMobilityLocationRepository,
} from '../../repository/mobility-location-repository.interface';
import {
  MOBILITY_USER_REPOSITORY,
  type IMobilityUserRepository,
} from '../../repository/mobility-user-repository.interface';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../../repository/transfer-request-repository.interface';
import type { MobilityAccessResponse } from '../../types/mobility-response.types';

@Injectable()
export class GetMobilityCapabilitiesUseCase {
  constructor(
    @Inject(MOBILITY_USER_REPOSITORY)
    private readonly userRepo: IMobilityUserRepository,
    @Inject(MOBILITY_LOCATION_REPOSITORY)
    private readonly locationRepo: IMobilityLocationRepository,
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
  ) {}

  async execute(jwt: JwtPayload): Promise<MobilityAccessResponse> {
    const user = await this.userRepo.findByIdWithMobility(jwt.sub);
    if (!user) {
      throw new NotFoundException(
        'Tu usuario aún no está registrado en Inplanner. Vuelve a iniciar sesión.',
      );
    }

    const roles = await this.userRepo.findRoles(jwt.sub);
    const superAdmin = isSuperAdmin(jwt);
    const jefatura = (await this.userRepo.countActiveReports(jwt.sub)) > 0;
    const pendingApprovals = await this.requestRepo.countPendingBySupervisor(
      jwt.sub,
    );
    const locations = await this.locationRepo.findAll(false);
    const motivo = getMobilityCreationBlockReason(user, {
      isSuperAdmin: superAdmin,
    });

    return {
      user: toMobilityUserSummary(user),
      company: user.company ? toMobilityCompanySummary(user.company) : null,
      supervisor: user.jefe ? toMobilityUserSummary(user.jefe) : null,
      roles: {
        es_finanzas: superAdmin || roles.includes(MobilityRole.FINANZAS),
        es_super_admin: superAdmin,
        es_jefatura: jefatura,
      },
      puede_crear: motivo === null,
      motivo_no_puede_crear: motivo,
      aprobaciones_pendientes: pendingApprovals,
      ubicaciones: locations.map(toMobilityLocationSummary),
    };
  }
}
