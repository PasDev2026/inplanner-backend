import { Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { ApproveTransferRequestUseCase } from '../use-cases/requests/approve-transfer-request.use-case';
import { CreateTransferRequestUseCase } from '../use-cases/requests/create-transfer-request.use-case';
import { FindTransferRequestUseCase } from '../use-cases/requests/find-transfer-request.use-case';
import { FindTransferRequestsUseCase } from '../use-cases/requests/find-transfer-requests.use-case';
import { GetTransferFileUrlUseCase } from '../use-cases/requests/get-transfer-file-url.use-case';
import { RegisterTransferPaymentUseCase } from '../use-cases/requests/register-transfer-payment.use-case';
import { UploadTransferEvidenceUseCase } from '../use-cases/requests/upload-transfer-evidence.use-case';
import { GetMobilityCapabilitiesUseCase } from '../use-cases/access/get-mobility-capabilities.use-case';
import type {
  ApprovalDto,
  CreateTransferRequestDto,
  QueryTransferRequestDto,
} from '../dtos/transfer-request.dto';
import type {
  MobilityAccessResponse,
  PaginatedResponse,
  TransferRequestDetail,
  TransferRequestListItem,
} from '../types/mobility-response.types';

@Injectable()
export class MobilityService {
  constructor(
    private readonly getCapabilitiesUseCase: GetMobilityCapabilitiesUseCase,
    private readonly findRequestsUseCase: FindTransferRequestsUseCase,
    private readonly findRequestUseCase: FindTransferRequestUseCase,
    private readonly createRequestUseCase: CreateTransferRequestUseCase,
    private readonly approveRequestUseCase: ApproveTransferRequestUseCase,
    private readonly uploadEvidenceUseCase: UploadTransferEvidenceUseCase,
    private readonly registerPaymentUseCase: RegisterTransferPaymentUseCase,
    private readonly getFileUrlUseCase: GetTransferFileUrlUseCase,
  ) {}

  getMe(user: JwtPayload): Promise<MobilityAccessResponse> {
    return this.getCapabilitiesUseCase.execute(user);
  }

  findAll(
    query: QueryTransferRequestDto,
    user: JwtPayload,
  ): Promise<PaginatedResponse<TransferRequestListItem>> {
    return this.findRequestsUseCase.execute(query, user);
  }

  async create(
    dto: CreateTransferRequestDto,
    user: JwtPayload,
  ): Promise<TransferRequestDetail> {
    const id = await this.createRequestUseCase.execute(dto, user);
    return this.findRequestUseCase.execute(id, user);
  }

  findOne(id: string, user: JwtPayload): Promise<TransferRequestDetail> {
    return this.findRequestUseCase.execute(id, user);
  }

  async approve(
    id: string,
    dto: ApprovalDto,
    user: JwtPayload,
  ): Promise<TransferRequestDetail> {
    await this.approveRequestUseCase.execute(id, dto, user);
    return this.findRequestUseCase.execute(id, user);
  }

  async uploadEvidence(
    id: string,
    finalAmount: number,
    files: Express.Multer.File[],
    user: JwtPayload,
  ): Promise<TransferRequestDetail> {
    await this.uploadEvidenceUseCase.execute(id, finalAmount, files, user);
    return this.findRequestUseCase.execute(id, user);
  }

  async registerPayment(
    id: string,
    method: string,
    origin: string | undefined,
    files: Express.Multer.File[] | undefined,
    user: JwtPayload,
  ): Promise<TransferRequestDetail> {
    await this.registerPaymentUseCase.execute(id, method, origin, files, user);
    return this.findRequestUseCase.execute(id, user);
  }

  getFileUrl(
    requestId: string,
    fileId: string,
    mode: 'preview' | 'download',
    user: JwtPayload,
  ) {
    return this.getFileUrlUseCase.execute(requestId, fileId, mode, user);
  }
}
