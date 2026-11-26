import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import {
  normalizeCatalogName,
  normalizePaymentCode,
} from '../../domain/mobility-input.util';
import { toPaymentMethodSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_PAYMENT_METHOD_REPOSITORY,
  type IMobilityPaymentMethodRepository,
} from '../../repository/mobility-payment-method-repository.interface';
import type { CreatePaymentMethodDto } from '../../dtos/catalogs.dto';
import type { PaymentMethodSummary } from '../../types/mobility-response.types';

@Injectable()
export class CreatePaymentMethodUseCase {
  constructor(
    @Inject(MOBILITY_PAYMENT_METHOD_REPOSITORY)
    private readonly methodRepo: IMobilityPaymentMethodRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    dto: CreatePaymentMethodDto,
    jwt: JwtPayload,
  ): Promise<PaymentMethodSummary> {
    this.access.assertSuperAdmin(jwt);

    const codigo = normalizePaymentCode(dto.codigo);
    if (await this.methodRepo.existsByCodigo(codigo)) {
      throw new ConflictException('Ya existe un método con ese código');
    }

    const method = this.methodRepo.create({
      codigo,
      nombre: normalizeCatalogName(dto.nombre, 'nombre del método'),
      origen_modo: dto.origen_modo,
      requiere_sustento: dto.requiere_sustento ?? true,
      activo: dto.activo ?? true,
      orden: dto.orden ?? 0,
    });

    const saved = await this.methodRepo.save(method);
    return toPaymentMethodSummary(saved);
  }
}
