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
import { toPaymentMethodSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_PAYMENT_METHOD_REPOSITORY,
  type IMobilityPaymentMethodRepository,
} from '../../repository/mobility-payment-method-repository.interface';
import type { UpdatePaymentMethodDto } from '../../dtos/catalogs.dto';
import type { PaymentMethodSummary } from '../../types/mobility-response.types';

@Injectable()
export class UpdatePaymentMethodUseCase {
  constructor(
    @Inject(MOBILITY_PAYMENT_METHOD_REPOSITORY)
    private readonly methodRepo: IMobilityPaymentMethodRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    id: string,
    dto: UpdatePaymentMethodDto,
    jwt: JwtPayload,
  ): Promise<PaymentMethodSummary> {
    this.access.assertSuperAdmin(jwt);

    const method = await this.methodRepo.findById(id);
    if (!method) {
      throw new NotFoundException('Método de pago no encontrado');
    }

    if (dto.codigo !== undefined) {
      const codigo = normalizePaymentCode(dto.codigo);
      if (await this.methodRepo.existsByCodigo(codigo, id)) {
        throw new ConflictException('Ya existe un método con ese código');
      }
      method.codigo = codigo;
    }

    if (dto.nombre !== undefined) {
      method.nombre = normalizeCatalogName(dto.nombre, 'nombre del método');
    }
    if (dto.origen_modo !== undefined) {
      method.origen_modo = dto.origen_modo;
    }
    if (dto.requiere_sustento !== undefined) {
      method.requiere_sustento = dto.requiere_sustento;
    }
    if (dto.activo !== undefined) {
      method.activo = dto.activo;
    }
    if (dto.orden !== undefined) {
      method.orden = dto.orden;
    }

    const saved = await this.methodRepo.save(method);
    return toPaymentMethodSummary(saved);
  }
}
