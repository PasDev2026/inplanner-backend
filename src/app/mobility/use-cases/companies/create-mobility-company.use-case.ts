import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import {
  normalizeMobilityName,
  normalizeRuc,
} from '../../domain/mobility-input.util';
import { toMobilityCompanySummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_COMPANY_REPOSITORY,
  type IMobilityCompanyRepository,
} from '../../repository/mobility-company-repository.interface';
import type { CreateMobilityCompanyDto } from '../../dtos/catalogs.dto';
import type { MobilityCompanySummary } from '../../types/mobility-response.types';

@Injectable()
export class CreateMobilityCompanyUseCase {
  constructor(
    @Inject(MOBILITY_COMPANY_REPOSITORY)
    private readonly companyRepo: IMobilityCompanyRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    dto: CreateMobilityCompanyDto,
    jwt: JwtPayload,
  ): Promise<MobilityCompanySummary> {
    this.access.assertSuperAdmin(jwt);

    const nombre = normalizeMobilityName(dto.nombre, 'nombre de la empresa');
    if (await this.companyRepo.existsByName(nombre)) {
      throw new ConflictException('Ya existe una empresa con ese nombre');
    }

    const ruc = dto.ruc ? normalizeRuc(dto.ruc) : null;
    if (ruc && (await this.companyRepo.existsByRuc(ruc))) {
      throw new ConflictException('Ya existe una empresa con ese RUC');
    }

    const company = this.companyRepo.create({
      nombre,
      ruc,
      activo: dto.activo ?? true,
    });
    const saved = await this.companyRepo.save(company);

    return toMobilityCompanySummary(saved);
  }
}
