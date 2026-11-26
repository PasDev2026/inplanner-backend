import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import type { UpdateMobilityLocationDto } from '../../dtos/catalogs.dto';
import type { MobilityLocationSummary } from '../../types/mobility-response.types';

@Injectable()
export class UpdateMobilityLocationUseCase {
  constructor(
    @Inject(MOBILITY_LOCATION_REPOSITORY)
    private readonly locationRepo: IMobilityLocationRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    id: string,
    dto: UpdateMobilityLocationDto,
    jwt: JwtPayload,
  ): Promise<MobilityLocationSummary> {
    this.access.assertSuperAdmin(jwt);

    const location = await this.locationRepo.findById(id);
    if (!location) {
      throw new NotFoundException('Ubicación no encontrada');
    }

    if (dto.nombre !== undefined) {
      const nombre = normalizeMobilityName(
        dto.nombre,
        'nombre de la ubicación',
      );
      if (await this.locationRepo.existsByName(nombre, id)) {
        throw new ConflictException('Ya existe una ubicación con ese nombre');
      }
      location.nombre = nombre;
    }

    if (dto.direccion !== undefined) {
      location.direccion = normalizeOptionalText(dto.direccion);
    }

    if (dto.activo !== undefined) {
      location.activo = dto.activo;
    }

    const saved = await this.locationRepo.save(location);
    return toMobilityLocationSummary(saved);
  }
}
