import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { isMobilityPreviewableMime } from '../../domain/mobility.enums';
import { MobilityAccessService } from '../../services/mobility-access.service';
import { MobilityStorageService } from '../../services/mobility-storage.service';
import {
  TRANSFER_REQUEST_REPOSITORY,
  type ITransferRequestRepository,
} from '../../repository/transfer-request-repository.interface';

@Injectable()
export class GetTransferFileUrlUseCase {
  constructor(
    @Inject(TRANSFER_REQUEST_REPOSITORY)
    private readonly requestRepo: ITransferRequestRepository,
    private readonly access: MobilityAccessService,
    private readonly storage: MobilityStorageService,
  ) {}

  async execute(
    requestId: string,
    fileId: string,
    mode: 'preview' | 'download',
    jwt: JwtPayload,
  ): Promise<{
    url: string;
    expiresInSeconds: number;
    fileName: string;
    mimeType: string;
  }> {
    const request = await this.requestRepo.findByIdWithRelations(requestId);
    if (!request) {
      throw new NotFoundException('Solicitud de traslado no encontrada');
    }

    const canAccess = await this.access.canAccessRequest(request, jwt);
    if (!canAccess) {
      throw new NotFoundException('Solicitud de traslado no encontrada');
    }

    const file = request.files?.find(
      (candidate) => candidate.id_file === fileId,
    );
    if (!file) {
      throw new NotFoundException('Archivo no encontrado');
    }

    if (mode === 'preview' && !isMobilityPreviewableMime(file.mime_type)) {
      throw new BadRequestException(
        'Este archivo no se puede previsualizar; usa mode=download',
      );
    }

    const signed = await this.storage.getSignedUrl(
      file.storage_key,
      file.file_name,
      file.mime_type,
      mode,
    );

    return {
      ...signed,
      fileName: file.file_name,
      mimeType: file.mime_type,
    };
  }
}
