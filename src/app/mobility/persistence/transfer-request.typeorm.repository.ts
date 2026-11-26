import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DB_SCHEMA } from '../../../config/schema';
import { TransferRequestEntity } from '../entities/transfer-request.entity';
import { TransferRequestEventEntity } from '../entities/transfer-request-event.entity';
import { TransferEventType, TransferStatus } from '../domain/mobility.enums';
import { QueryTransferRequestDto } from '../dtos/transfer-request.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';
import type { ITransferRequestRepository } from '../repository/transfer-request-repository.interface';

@Injectable()
export class TransferRequestTypeormRepository implements ITransferRequestRepository {
  constructor(
    @InjectRepository(TransferRequestEntity)
    private readonly repo: Repository<TransferRequestEntity>,
    @InjectRepository(TransferRequestEventEntity)
    private readonly eventRepo: Repository<TransferRequestEventEntity>,
  ) {}

  create(partial: Partial<TransferRequestEntity>): TransferRequestEntity {
    return this.repo.create(partial);
  }

  save(request: TransferRequestEntity): Promise<TransferRequestEntity> {
    return this.repo.save(request);
  }

  findById(id: string): Promise<TransferRequestEntity | null> {
    return this.repo.findOne({ where: { id_request: id } });
  }

  findByIdWithRelations(id: string): Promise<TransferRequestEntity | null> {
    return this.repo.findOne({
      where: { id_request: id },
      relations: {
        company: true,
        requester: true,
        supervisor: true,
        origin_location: true,
        destination_location: true,
        files: { uploaded_by: true },
        events: { actor: true },
        payment: {
          paid_by: true,
          payment_method: true,
          payment_source: true,
        },
      },
    });
  }

  async findWithPagination(
    query: QueryTransferRequestDto,
    userId: string,
  ): Promise<PaginatedResult<TransferRequestEntity>> {
    const scope = query.scope ?? 'mine';

    const qb = this.repo
      .createQueryBuilder('tr')
      .leftJoinAndSelect('tr.company', 'company')
      .leftJoinAndSelect('tr.requester', 'requester')
      .leftJoinAndSelect('tr.supervisor', 'supervisor')
      .leftJoinAndSelect('tr.origin_location', 'origin_location')
      .leftJoinAndSelect('tr.destination_location', 'destination_location')
      .leftJoinAndSelect('tr.payment', 'payment')
      .leftJoinAndSelect('payment.payment_method', 'payment_method')
      .leftJoinAndSelect('payment.payment_source', 'payment_source');

    if (scope === 'mine') {
      qb.andWhere('tr.requester_id = :userId', { userId });
    } else if (scope === 'approvals') {
      qb.andWhere('tr.supervisor_id = :userId', { userId });
    } else if (scope === 'finance') {
      qb.andWhere('tr.status <> :pendingSupervisor', {
        pendingSupervisor: TransferStatus.PENDIENTE_JEFATURA,
      });
      qb.andWhere(
        `(tr.status <> :rejected OR EXISTS (
          SELECT 1 FROM ${DB_SCHEMA}.transfer_request_events event
          WHERE event.request_id = tr.id_request
            AND event.event_type = :financeRejected
        ))`,
        {
          rejected: TransferStatus.RECHAZADO,
          financeRejected: TransferEventType.FINANCE_REJECTED,
        },
      );
    }

    if (query.status) {
      qb.andWhere('tr.status = :status', { status: query.status });
    }
    if (query.company_id) {
      qb.andWhere('tr.company_id = :companyId', {
        companyId: query.company_id,
      });
    }
    if (query.date_from) {
      qb.andWhere('tr.travel_date >= :dateFrom', {
        dateFrom: query.date_from.slice(0, 10),
      });
    }
    if (query.date_to) {
      qb.andWhere('tr.travel_date <= :dateTo', {
        dateTo: query.date_to.slice(0, 10),
      });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        `(tr.reason ILIKE :search
          OR requester.name ILIKE :search
          OR requester.apellido_paterno ILIKE :search
          OR requester.apellido_materno ILIKE :search
          OR company.nombre ILIKE :search)`,
        { search: `%${query.search.trim()}%` },
      );
    }

    qb.orderBy('tr.created_at', 'DESC').addOrderBy('tr.id_request', 'DESC');
    qb.skip((query.page - 1) * query.limit).take(query.limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  countPendingBySupervisor(userId: string): Promise<number> {
    return this.repo.count({
      where: {
        supervisor_id: userId,
        status: TransferStatus.PENDIENTE_JEFATURA,
      },
    });
  }

  async existsFinanceRejection(requestId: string): Promise<boolean> {
    const count = await this.eventRepo.count({
      where: {
        request_id: requestId,
        event_type: TransferEventType.FINANCE_REJECTED,
      },
    });
    return count > 0;
  }
}
