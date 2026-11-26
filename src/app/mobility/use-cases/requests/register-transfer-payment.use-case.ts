import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import {
  PaymentOriginMode,
  PaymentStatus,
  TransferEventType,
  TransferFileKind,
  TransferStatus,
} from '../../domain/mobility.enums';
import { MobilityStatusPolicy } from '../../domain/mobility-status.policy';
import { TransferPaymentEntity } from '../../entities/transfer-payment.entity';
import { TransferRequestEntity } from '../../entities/transfer-request.entity';
import { TransferRequestEventEntity } from '../../entities/transfer-request-event.entity';
import { MobilityPaymentSourceEntity } from '../../entities/mobility-payment-source.entity';
import { TransferRequestFileEntity } from '../../entities/transfer-request-file.entity';
import {
  MOBILITY_PAYMENT_METHOD_REPOSITORY,
  type IMobilityPaymentMethodRepository,
} from '../../repository/mobility-payment-method-repository.interface';
import {
  MOBILITY_PAYMENT_SOURCE_REPOSITORY,
  type IMobilityPaymentSourceRepository,
} from '../../repository/mobility-payment-source-repository.interface';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../../repository/transfer-request-repository.interface';
import { MobilityAccessService } from '../../services/mobility-access.service';
import { MobilityStorageService } from '../../services/mobility-storage.service';
import { EventsService } from '../../../../modules/events/events.service';

@Injectable()
export class RegisterTransferPaymentUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
    @Inject(MOBILITY_PAYMENT_METHOD_REPOSITORY)
    private readonly methodRepo: IMobilityPaymentMethodRepository,
    @Inject(MOBILITY_PAYMENT_SOURCE_REPOSITORY)
    private readonly sourceRepo: IMobilityPaymentSourceRepository,
    private readonly access: MobilityAccessService,
    private readonly storage: MobilityStorageService,
    private readonly events: EventsService,
  ) {}

  async execute(
    id: string,
    methodCode: string,
    originCode: string | undefined,
    files: Express.Multer.File[] | undefined,
    jwt: JwtPayload,
  ): Promise<void> {
    await this.access.assertFinance(jwt);

    const normalizedMethodCode = methodCode.trim().toUpperCase();
    const normalizedOriginCode = originCode?.trim().toUpperCase();

    const method = await this.methodRepo.findByCodigo(normalizedMethodCode);
    if (!method || !method.activo) {
      throw new BadRequestException('Método de pago no válido');
    }

    let source: MobilityPaymentSourceEntity | null = null;
    if (normalizedOriginCode) {
      source = await this.sourceRepo.findByCodigo(normalizedOriginCode);
      if (!source || !source.activo) {
        throw new BadRequestException('Origen de pago no válido');
      }
    }

    if (method.origen_modo === PaymentOriginMode.NO && source) {
      throw new BadRequestException('Este método de pago no lleva origen');
    }
    if (method.origen_modo === PaymentOriginMode.OBLIGATORIO && !source) {
      throw new BadRequestException(
        'Debes indicar el origen del abono para este método',
      );
    }

    const hasFiles = Boolean(files?.length);
    if (method.requiere_sustento && !hasFiles) {
      throw new BadRequestException('Debes adjuntar el documento de abono');
    }
    if (!method.requiere_sustento && hasFiles) {
      throw new BadRequestException(
        'Este método de pago no lleva documento de abono',
      );
    }

    const request = await this.requestRepo.findById(id);
    if (!request) {
      throw new NotFoundException('Solicitud de traslado no encontrada');
    }
    if (!MobilityStatusPolicy.canRegisterPayment(request.status)) {
      throw new BadRequestException(
        'Solo se puede pagar una solicitud en estado Sustentado',
      );
    }

    const uploaded: Array<{
      file: Express.Multer.File;
      storageKey: string;
      fileName: string;
    }> = [];

    try {
      for (const file of files ?? []) {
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
        if (!MobilityStatusPolicy.canRegisterPayment(locked.status)) {
          throw new BadRequestException(
            'La solicitud ya no está en estado Sustentado',
          );
        }

        locked.status = MobilityStatusPolicy.nextStatusAfterPayment();
        locked.updated_at = new Date();
        locked.closed_at = new Date();
        await manager.save(locked);

        let payment = await manager.findOne(TransferPaymentEntity, {
          where: { request_id: id },
        });
        if (!payment) {
          payment = manager.create(TransferPaymentEntity, {
            request_id: id,
            status: PaymentStatus.PENDIENTE,
          });
        }

        payment.status = PaymentStatus.PAGADO;
        payment.method = method.codigo;
        payment.origin = source?.codigo ?? null;
        payment.paid_by_id = jwt.sub;
        payment.paid_at = new Date();
        await manager.save(payment);

        for (const item of uploaded) {
          const fileEntity = manager.create(TransferRequestFileEntity, {
            request_id: id,
            kind: TransferFileKind.SUSTENTO_DEVOLUCION,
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
          event_type: TransferEventType.PAYMENT_REGISTERED,
          from_status: TransferStatus.SUSTENTADO,
          to_status: TransferStatus.PAGADO,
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
      status: TransferStatus.PAGADO,
      event: 'PAYMENT',
    });
  }
}
