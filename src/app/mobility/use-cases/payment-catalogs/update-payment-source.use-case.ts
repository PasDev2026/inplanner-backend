import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import {
  normalizeCatalogName,
  normalizePaymentCode,
} from '../../domain/mobility-input.util';
import { toPaymentSourceSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_PAYMENT_SOURCE_REPOSITORY,
  type IMobilityPaymentSourceRepository,
} from '../../repository/mobility-payment-source-repository.interface';
import type { UpdatePaymentSourceDto } from '../../dtos/catalogs.dto';
import type { PaymentSourceSummary } from '../../types/mobility-response.types';

@Injectable()
export class UpdatePaymentSourceUseCase {
  constructor(
    @Inject(MOBILITY_PAYMENT_SOURCE_REPOSITORY)
    private readonly sourceRepo: IMobilityPaymentSourceRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    id: string,
    dto: UpdatePaymentSourceDto,
    jwt: JwtPayload,
  ): Promise<PaymentSourceSummary> {
    this.access.assertSuperAdmin(jwt);

    const source = await this.sourceRepo.findById(id);
    if (!source) {
      throw new NotFoundException('Origen de pago no encontrado');
    }

    if (dto.codigo !== undefined) {
      const codigo = normalizePaymentCode(dto.codigo);
      if (await this.sourceRepo.existsByCodigo(codigo, id)) {
        throw new ConflictException('Ya existe un origen con ese código');
      }
      source.codigo = codigo;
    }

    if (dto.nombre !== undefined) {
      source.nombre = normalizeCatalogName(dto.nombre, 'nombre del origen');
    }
    if (dto.activo !== undefined) {
      source.activo = dto.activo;
    }
    if (dto.orden !== undefined) {
      source.orden = dto.orden;
    }

    const saved = await this.sourceRepo.save(source);
    return toPaymentSourceSummary(saved);
  }
}
