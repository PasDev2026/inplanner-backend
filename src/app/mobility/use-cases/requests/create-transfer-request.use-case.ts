import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../../../common/helpers/user-auth.helper';
import { getMobilityCreationBlockReason } from '../../domain/mobility-creation.policy';
import {
  PaymentStatus,
  TransferEventType,
  TransferStatus,
} from '../../domain/mobility.enums';
import { normalizeOptionalText } from '../../domain/mobility-input.util';
import { TransferPaymentEntity } from '../../entities/transfer-payment.entity';
import { TransferRequestEntity } from '../../entities/transfer-request.entity';
import { TransferRequestEventEntity } from '../../entities/transfer-request-event.entity';
import type { CreateTransferRequestDto } from '../../dtos/transfer-request.dto';
import {
  MOBILITY_COMPANY_REPOSITORY,
  type IMobilityCompanyRepository,
} from '../../repository/mobility-company-repository.interface';
import {
  MOBILITY_LOCATION_REPOSITORY,
  type IMobilityLocationRepository,
} from '../../repository/mobility-location-repository.interface';
import {
  MOBILITY_USER_REPOSITORY,
  type IMobilityUserRepository,
} from '../../repository/mobility-user-repository.interface';
import { EventsService } from '../../../../modules/events/events.service';

interface ResolvedEndpoint {
  location_id: string | null;
  other: string | null;
  nombre: string;
}

@Injectable()
export class CreateTransferRequestUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(MOBILITY_COMPANY_REPOSITORY)
    private readonly companyRepo: IMobilityCompanyRepository,
    @Inject(MOBILITY_LOCATION_REPOSITORY)
    private readonly locationRepo: IMobilityLocationRepository,
    @Inject(MOBILITY_USER_REPOSITORY)
    private readonly userRepo: IMobilityUserRepository,
    private readonly events: EventsService,
  ) {}

  async execute(
    dto: CreateTransferRequestDto,
    jwt: JwtPayload,
  ): Promise<string> {
    const user = await this.userRepo.findByIdWithMobility(jwt.sub);
    if (!user) {
      throw new NotFoundException(
        'Tu usuario aún no está registrado en Inplanner. Vuelve a iniciar sesión.',
      );
    }

    const superAdmin = isSuperAdmin(jwt);
    const motivo = getMobilityCreationBlockReason(user, {
      isSuperAdmin: superAdmin,
    });
    if (motivo) {
      throw new BadRequestException(motivo);
    }

    if (dto.company_id !== user.company_id) {
      throw new ForbiddenException(
        'Solo puedes solicitar traslados con la empresa a la que perteneces',
      );
    }

    const company = await this.companyRepo.findById(dto.company_id);
    if (!company) {
      throw new NotFoundException('Empresa no encontrada');
    }
    if (!company.activo) {
      throw new BadRequestException('La empresa está inactiva');
    }

    const origin = await this.resolveEndpoint(
      dto.origin_location_id,
      dto.origin_other,
      'origen',
    );
    const destination = await this.resolveEndpoint(
      dto.destination_location_id,
      dto.destination_other,
      'destino',
    );
    this.assertDifferentEndpoints(origin, destination);

    const reason = dto.reason.replace(/\s+/g, ' ').trim();
    if (reason.length < 3) {
      throw new BadRequestException('El motivo del viaje es demasiado corto');
    }

    const supervisorId = superAdmin
      ? user.jefe_id && user.jefe?.estado
        ? user.jefe_id
        : null
      : user.jefe_id;

    const id = await this.dataSource.transaction(async (manager) => {
      const request = manager.create(TransferRequestEntity, {
        company_id: dto.company_id,
        requester_id: jwt.sub,
        supervisor_id: supervisorId,
        travel_date: dto.travel_date.slice(0, 10),
        origin_location_id: origin.location_id,
        origin_other: origin.other,
        destination_location_id: destination.location_id,
        destination_other: destination.other,
        reason,
        estimated_amount: dto.estimated_amount,
        currency: 'PEN',
        status: TransferStatus.PENDIENTE_JEFATURA,
        final_amount: null,
        closed_at: null,
      });
      const saved = await manager.save(request);

      const payment = manager.create(TransferPaymentEntity, {
        request_id: saved.id_request,
        status: PaymentStatus.PENDIENTE,
      });
      await manager.save(payment);

      const event = manager.create(TransferRequestEventEntity, {
        request_id: saved.id_request,
        event_type: TransferEventType.CREATED,
        from_status: null,
        to_status: TransferStatus.PENDIENTE_JEFATURA,
        actor_id: jwt.sub,
        comment: null,
      });
      await manager.save(event);

      return saved.id_request;
    });

    this.events.emitMobilityRequestChanged({
      id_request: id,
      status: TransferStatus.PENDIENTE_JEFATURA,
      event: 'CREATED',
    });

    return id;
  }

  private async resolveEndpoint(
    locationId: string | undefined,
    other: string | undefined,
    label: string,
  ): Promise<ResolvedEndpoint> {
    const hasLocation = Boolean(locationId);
    const normalizedOther = normalizeOptionalText(other);
    const hasOther = Boolean(normalizedOther);

    if (hasLocation === hasOther) {
      throw new BadRequestException(
        `Debes indicar el ${label} del catálogo o escribirlo, pero no ambos`,
      );
    }

    if (hasLocation) {
      const location = await this.locationRepo.findById(locationId as string);
      if (!location) {
        throw new NotFoundException('Ubicación no encontrada');
      }
      if (!location.activo) {
        throw new BadRequestException('La ubicación está inactiva');
      }
      return {
        location_id: location.id_location,
        other: null,
        nombre: location.nombre,
      };
    }

    return {
      location_id: null,
      other: normalizedOther,
      nombre: normalizedOther as string,
    };
  }

  private assertDifferentEndpoints(
    origin: ResolvedEndpoint,
    destination: ResolvedEndpoint,
  ): void {
    if (
      origin.location_id &&
      destination.location_id &&
      origin.location_id === destination.location_id
    ) {
      throw new BadRequestException(
        'El origen y el destino deben ser distintos',
      );
    }

    if (
      this.normalizeText(origin.nombre) ===
      this.normalizeText(destination.nombre)
    ) {
      throw new BadRequestException(
        'El origen y el destino deben ser distintos',
      );
    }
  }

  private normalizeText(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
}
