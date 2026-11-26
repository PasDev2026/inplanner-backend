import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { MobilityCatalogsService } from '../services/mobility-catalogs.service';
import {
  CreateMobilityLocationDto,
  UpdateMobilityLocationDto,
} from '../dtos/catalogs.dto';

@ApiTags('Movilidad - Ubicaciones')
@ApiBearerAuth('access-token')
@Controller('mobility/locations')
export class MobilityLocationsController {
  constructor(private readonly catalogs: MobilityCatalogsService) {}

  @Get()
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar ubicaciones',
    description:
      'Devuelve las ubicaciones activas. Con incluir_inactivos=true requiere rol de administración',
  })
  @ApiQuery({
    name: 'incluir_inactivos',
    required: false,
    type: Boolean,
    description: 'Incluye ubicaciones inactivas (solo administradores)',
  })
  @ApiResponse({ status: 200, description: 'Listado de ubicaciones' })
  findAll(
    @Query('incluir_inactivos') includeInactive: string | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.findLocations(includeInactive === 'true', user);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Crear ubicación' })
  @ApiResponse({ status: 201, description: 'Ubicación creada' })
  create(
    @Body() dto: CreateMobilityLocationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.createLocation(dto, user);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Actualizar ubicación' })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la ubicación' })
  @ApiResponse({ status: 200, description: 'Ubicación actualizada' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMobilityLocationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.updateLocation(id, dto, user);
  }
}
