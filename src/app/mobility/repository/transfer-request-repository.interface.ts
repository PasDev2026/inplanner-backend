import { InjectionToken } from '@nestjs/common';
import { TransferRequestEntity } from '../entities/transfer-request.entity';
import { QueryTransferRequestDto } from '../dtos/transfer-request.dto';
import { PaginatedResult } from '../../../common/interfaces/pagination.interface';

export const TRANSFER_REQUEST_REPOSITORY =
  'TRANSFER_REQUEST_REPOSITORY' as InjectionToken;

export interface ITransferRequestRepository {
  create(partial: Partial<TransferRequestEntity>): TransferRequestEntity;
  save(request: TransferRequestEntity): Promise<TransferRequestEntity>;
  findById(id: string): Promise<TransferRequestEntity | null>;
  findByIdWithRelations(id: string): Promise<TransferRequestEntity | null>;
  findWithPagination(
    query: QueryTransferRequestDto,
    userId: string,
  ): Promise<PaginatedResult<TransferRequestEntity>>;
  countPendingBySupervisor(userId: string): Promise<number>;
  existsFinanceRejection(requestId: string): Promise<boolean>;
}
