import { ConflictException, Inject, Injectable } from '@nestjs/common';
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
import type { CreatePaymentSourceDto } from '../../dtos/catalogs.dto';
import type { PaymentSourceSummary } from '../../types/mobility-response.types';

@Injectable()
export class CreatePaymentSourceUseCase {
  constructor(
    @Inject(MOBILITY_PAYMENT_SOURCE_REPOSITORY)
    private readonly sourceRepo: IMobilityPaymentSourceRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    dto: CreatePaymentSourceDto,
    jwt: JwtPayload,
  ): Promise<PaymentSourceSummary> {
    this.access.assertSuperAdmin(jwt);

    const codigo = normalizePaymentCode(dto.codigo);
    if (await this.sourceRepo.existsByCodigo(codigo)) {
      throw new ConflictException('Ya existe un origen con ese código');
    }

    const source = this.sourceRepo.create({
      codigo,
      nombre: normalizeCatalogName(dto.nombre, 'nombre del origen'),
      activo: dto.activo ?? true,
      orden: dto.orden ?? 0,
    });

    const saved = await this.sourceRepo.save(source);
    return toPaymentSourceSummary(saved);
  }
}
