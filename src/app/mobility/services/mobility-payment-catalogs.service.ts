import { Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { CreatePaymentMethodUseCase } from '../use-cases/payment-catalogs/create-payment-method.use-case';
import { CreatePaymentSourceUseCase } from '../use-cases/payment-catalogs/create-payment-source.use-case';
import { FindPaymentMethodsUseCase } from '../use-cases/payment-catalogs/find-payment-methods.use-case';
import { FindPaymentSourcesUseCase } from '../use-cases/payment-catalogs/find-payment-sources.use-case';
import { UpdatePaymentMethodUseCase } from '../use-cases/payment-catalogs/update-payment-method.use-case';
import { UpdatePaymentSourceUseCase } from '../use-cases/payment-catalogs/update-payment-source.use-case';
import type {
  CreatePaymentMethodDto,
  CreatePaymentSourceDto,
  UpdatePaymentMethodDto,
  UpdatePaymentSourceDto,
} from '../dtos/catalogs.dto';
import type {
  PaymentMethodSummary,
  PaymentSourceSummary,
} from '../types/mobility-response.types';
import { EventsService } from '../../../modules/events/events.service';

@Injectable()
export class MobilityPaymentCatalogsService {
  constructor(
    private readonly findMethodsUseCase: FindPaymentMethodsUseCase,
    private readonly createMethodUseCase: CreatePaymentMethodUseCase,
    private readonly updateMethodUseCase: UpdatePaymentMethodUseCase,
    private readonly findSourcesUseCase: FindPaymentSourcesUseCase,
    private readonly createSourceUseCase: CreatePaymentSourceUseCase,
    private readonly updateSourceUseCase: UpdatePaymentSourceUseCase,
    private readonly events: EventsService,
  ) {}

  findMethods(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<PaymentMethodSummary[]> {
    return this.findMethodsUseCase.execute(includeInactive, jwt);
  }

  async createMethod(
    dto: CreatePaymentMethodDto,
    jwt: JwtPayload,
  ): Promise<PaymentMethodSummary> {
    const method = await this.createMethodUseCase.execute(dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'PAYMENT_METHODS',
      action: 'CREATED',
    });
    return method;
  }

  async updateMethod(
    id: string,
    dto: UpdatePaymentMethodDto,
    jwt: JwtPayload,
  ): Promise<PaymentMethodSummary> {
    const method = await this.updateMethodUseCase.execute(id, dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'PAYMENT_METHODS',
      action: 'UPDATED',
    });
    return method;
  }

  findSources(
    includeInactive: boolean,
    jwt: JwtPayload,
  ): Promise<PaymentSourceSummary[]> {
    return this.findSourcesUseCase.execute(includeInactive, jwt);
  }

  async createSource(
    dto: CreatePaymentSourceDto,
    jwt: JwtPayload,
  ): Promise<PaymentSourceSummary> {
    const source = await this.createSourceUseCase.execute(dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'PAYMENT_SOURCES',
      action: 'CREATED',
    });
    return source;
  }

  async updateSource(
    id: string,
    dto: UpdatePaymentSourceDto,
    jwt: JwtPayload,
  ): Promise<PaymentSourceSummary> {
    const source = await this.updateSourceUseCase.execute(id, dto, jwt);
    this.events.emitMobilityCatalogsChanged({
      scope: 'PAYMENT_SOURCES',
      action: 'UPDATED',
    });
    return source;
  }
}
