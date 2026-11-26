import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import {
  normalizeMobilityName,
  normalizeOptionalText,
} from '../../domain/mobility-input.util';
import { toMobilityLocationSummary } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_LOCATION_REPOSITORY,
  type IMobilityLocationRepository,
} from '../../repository/mobility-location-repository.interface';
import type { CreateMobilityLocationDto } from '../../dtos/catalogs.dto';
import type { MobilityLocationSummary } from '../../types/mobility-response.types';

@Injectable()
export class CreateMobilityLocationUseCase {
  constructor(
    @Inject(MOBILITY_LOCATION_REPOSITORY)
    private readonly locationRepo: IMobilityLocationRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    dto: CreateMobilityLocationDto,
    jwt: JwtPayload,
  ): Promise<MobilityLocationSummary> {
    this.access.assertSuperAdmin(jwt);

    const nombre = normalizeMobilityName(dto.nombre, 'nombre de la ubicación');
    if (await this.locationRepo.existsByName(nombre)) {
      throw new ConflictException('Ya existe una ubicación con ese nombre');
    }

    const location = this.locationRepo.create({
      nombre,
      direccion: normalizeOptionalText(dto.direccion),
      activo: dto.activo ?? true,
    });
    const saved = await this.locationRepo.save(location);

    return toMobilityLocationSummary(saved);
  }
}
