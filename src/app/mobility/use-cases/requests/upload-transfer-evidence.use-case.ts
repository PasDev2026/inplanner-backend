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
import {
  TransferEventType,
  TransferFileKind,
  TransferStatus,
} from '../../domain/mobility.enums';
import { MobilityStatusPolicy } from '../../domain/mobility-status.policy';
import { TransferRequestEntity } from '../../entities/transfer-request.entity';
import { TransferRequestEventEntity } from '../../entities/transfer-request-event.entity';
import { TransferRequestFileEntity } from '../../entities/transfer-request-file.entity';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../../repository/transfer-request-repository.interface';
import { MobilityStorageService } from '../../services/mobility-storage.service';
import { EventsService } from '../../../../modules/events/events.service';

@Injectable()
export class UploadTransferEvidenceUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
    private readonly storage: MobilityStorageService,
    private readonly events: EventsService,
  ) {}

  async execute(
    id: string,
    finalAmount: number,
    files: Express.Multer.File[],
    jwt: JwtPayload,
  ): Promise<void> {
    const request = await this.requestRepo.findById(id);
    if (!request) {
      throw new NotFoundException('Solicitud de traslado no encontrada');
    }
    if (!MobilityStatusPolicy.canUploadEvidence(request.status)) {
      throw new BadRequestException(
        'Solo se puede cargar el sustento cuando la solicitud está en estado OK',
      );
    }
    if (request.requester_id !== jwt.sub && !isSuperAdmin(jwt)) {
      throw new ForbiddenException(
        'Solo el solicitante puede cargar el sustento',
      );
    }
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      throw new BadRequestException('El monto final debe ser mayor que 0');
    }
    if (!files?.length) {
      throw new BadRequestException('Debes adjuntar al menos una evidencia');
    }

    const uploaded: Array<{
      file: Express.Multer.File;
      storageKey: string;
      fileName: string;
    }> = [];

    try {
      for (const file of files) {
        this.storage.validateFile(file);
        const { storageKey } = await this.storage.upload(file, id);
        uploaded.push({
          file,
          storageKey,
          fileName: this.storage.normalizeFileName(file.originalname),
        });
      }

      await this.dataSource.transaction(async (manager) => {
        const locked = await manager.findOne(TransferRequestEntity, {
          where: { id_request: id },
          lock: { mode: 'pessimistic_write' },
        });
        if (!locked) {
          throw new NotFoundException('Solicitud de traslado no encontrada');
        }
        if (!MobilityStatusPolicy.canUploadEvidence(locked.status)) {
          throw new BadRequestException('La solicitud ya no está en estado OK');
        }
        if (locked.requester_id !== jwt.sub && !isSuperAdmin(jwt)) {
          throw new ForbiddenException(
            'Solo el solicitante puede cargar el sustento',
          );
        }

        locked.final_amount = finalAmount;
        locked.status = MobilityStatusPolicy.nextStatusAfterEvidence();
        locked.updated_at = new Date();
        await manager.save(locked);

        for (const item of uploaded) {
          const fileEntity = manager.create(TransferRequestFileEntity, {
            request_id: id,
            kind: TransferFileKind.EVIDENCIA,
            file_name: item.fileName,
            mime_type: item.file.mimetype,
            bytes: item.file.size,
            storage_key: item.storageKey,
            uploaded_by_id: jwt.sub,
          });
          await manager.save(fileEntity);
        }

        const event = manager.create(TransferRequestEventEntity, {
          request_id: id,
          event_type: TransferEventType.EVIDENCE_UPLOADED,
          from_status: TransferStatus.OK,
          to_status: TransferStatus.SUSTENTADO,
          actor_id: jwt.sub,
          comment: null,
        });
        await manager.save(event);
      });
    } catch (error) {
      await Promise.all(
        uploaded.map((item) =>
          this.storage.delete(item.storageKey).catch(() => undefined),
        ),
      );
      throw error;
    }

    this.events.emitMobilityRequestChanged({
      id_request: id,
      status: TransferStatus.SUSTENTADO,
      event: 'EVIDENCE',
    });
  }
}
