import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import type { UpdateMobilityCompanyDto } from '../../dtos/catalogs.dto';
import type { MobilityCompanySummary } from '../../types/mobility-response.types';

@Injectable()
export class UpdateMobilityCompanyUseCase {
  constructor(
    @Inject(MOBILITY_COMPANY_REPOSITORY)
    private readonly companyRepo: IMobilityCompanyRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    id: string,
    dto: UpdateMobilityCompanyDto,
    jwt: JwtPayload,
  ): Promise<MobilityCompanySummary> {
    this.access.assertSuperAdmin(jwt);

    const company = await this.companyRepo.findById(id);
    if (!company) {
      throw new NotFoundException('Empresa no encontrada');
    }

    if (dto.nombre !== undefined) {
      const nombre = normalizeMobilityName(dto.nombre, 'nombre de la empresa');
      if (await this.companyRepo.existsByName(nombre, id)) {
        throw new ConflictException('Ya existe una empresa con ese nombre');
      }
      company.nombre = nombre;
    }

    if (dto.ruc !== undefined) {
      const ruc = dto.ruc ? normalizeRuc(dto.ruc) : null;
      if (ruc && (await this.companyRepo.existsByRuc(ruc, id))) {
        throw new ConflictException('Ya existe una empresa con ese RUC');
      }
      company.ruc = ruc;
    }

    if (dto.activo !== undefined) {
      company.activo = dto.activo;
    }

    const saved = await this.companyRepo.save(company);
    return toMobilityCompanySummary(saved);
  }
}
