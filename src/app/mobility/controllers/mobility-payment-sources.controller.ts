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
import { MobilityPaymentCatalogsService } from '../services/mobility-payment-catalogs.service';
import {
  CreatePaymentSourceDto,
  UpdatePaymentSourceDto,
} from '../dtos/catalogs.dto';

@ApiTags('Movilidad - Orígenes de pago')
@ApiBearerAuth('access-token')
@Controller('mobility/payment-sources')
export class MobilityPaymentSourcesController {
  constructor(private readonly catalogs: MobilityPaymentCatalogsService) {}

  @Get()
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar orígenes de pago',
    description:
      'Devuelve los orígenes activos. Con incluir_inactivos=true requiere superadministrador',
  })
  @ApiQuery({
    name: 'incluir_inactivos',
    required: false,
    type: Boolean,
  })
  @ApiResponse({ status: 200, description: 'Listado de orígenes' })
  findAll(
    @Query('incluir_inactivos') includeInactive: string | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.findSources(includeInactive === 'true', user);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Crear origen de pago' })
  @ApiResponse({ status: 201, description: 'Origen creado' })
  create(@Body() dto: CreatePaymentSourceDto, @CurrentUser() user: JwtPayload) {
    return this.catalogs.createSource(dto, user);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Actualizar origen de pago' })
  @ApiParam({ name: 'id', type: String, description: 'UUID del origen' })
  @ApiResponse({ status: 200, description: 'Origen actualizado' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePaymentSourceDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.updateSource(id, dto, user);
  }
}
