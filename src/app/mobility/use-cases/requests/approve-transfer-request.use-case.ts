import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { isSuperAdmin } from '../../../../common/helpers/user-auth.helper';
import { TransferEventType, TransferStatus } from '../../domain/mobility.enums';
import { MobilityStatusPolicy } from '../../domain/mobility-status.policy';
import { TransferRequestEntity } from '../../entities/transfer-request.entity';
import { TransferRequestEventEntity } from '../../entities/transfer-request-event.entity';
import type { ApprovalDto } from '../../dtos/transfer-request.dto';
import { MobilityAccessService } from '../../services/mobility-access.service';
import { EventsService } from '../../../../modules/events/events.service';

@Injectable()
export class ApproveTransferRequestUseCase {
  constructor(
    private readonly dataSource: DataSource,
    private readonly access: MobilityAccessService,
    private readonly events: EventsService,
  ) {}

  async execute(id: string, dto: ApprovalDto, jwt: JwtPayload): Promise<void> {
    const superAdmin = isSuperAdmin(jwt);
    const finance = superAdmin || (await this.access.isFinance(jwt.sub));
    let changedStatus: TransferStatus | null = null;

    await this.dataSource.transaction(async (manager) => {
      const request = await manager.findOne(TransferRequestEntity, {
        where: { id_request: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!request) {
        throw new NotFoundException('Solicitud de traslado no encontrada');
      }

      const approved = dto.action === 'APROBAR';
      const comment = dto.comment?.trim() || null;
      let fromStatus: TransferStatus;
      let toStatus: TransferStatus;
      let eventType: TransferEventType;

      if (MobilityStatusPolicy.isSupervisorStage(request.status)) {
        if (request.supervisor_id !== jwt.sub && !superAdmin) {
          throw new ForbiddenException(
            'Solo la jefatura asignada puede aprobar esta solicitud',
          );
        }
        if (!approved && !comment) {
          throw new BadRequestException(
            'Debes indicar un comentario para rechazar la solicitud',
          );
        }

        fromStatus = request.status;
        toStatus = approved
          ? MobilityStatusPolicy.nextStatusAfterSupervisorApproval()
          : TransferStatus.RECHAZADO;
        eventType = approved
          ? TransferEventType.SUPERVISOR_APPROVED
          : TransferEventType.SUPERVISOR_REJECTED;
      } else if (MobilityStatusPolicy.isFinanceStage(request.status)) {
        if (!finance) {
          throw new ForbiddenException(
            'Solo Finanzas o Controller pueden aprobar esta solicitud',
          );
        }
        if (!approved && !comment) {
          throw new BadRequestException(
            'Debes indicar un comentario para rechazar la solicitud',
          );
        }

        fromStatus = request.status;
        toStatus = approved
          ? MobilityStatusPolicy.nextStatusAfterFinanceApproval()
          : TransferStatus.RECHAZADO;
        eventType = approved
          ? TransferEventType.FINANCE_APPROVED
          : TransferEventType.FINANCE_REJECTED;
      } else {
        throw new BadRequestException(
          'La solicitud no está pendiente de aprobación',
        );
      }

      request.status = toStatus;
      request.updated_at = new Date();
      if (MobilityStatusPolicy.isClosed(toStatus)) {
        request.closed_at = new Date();
      }
      await manager.save(request);

      const event = manager.create(TransferRequestEventEntity, {
        request_id: request.id_request,
        event_type: eventType,
        from_status: fromStatus,
        to_status: toStatus,
        actor_id: jwt.sub,
        comment,
      });
      await manager.save(event);

      changedStatus = toStatus;
    });

    if (changedStatus) {
      this.events.emitMobilityRequestChanged({
        id_request: id,
        status: changedStatus,
        event:
          changedStatus === TransferStatus.RECHAZADO ? 'REJECTED' : 'APPROVED',
      });
    }
  }
}
