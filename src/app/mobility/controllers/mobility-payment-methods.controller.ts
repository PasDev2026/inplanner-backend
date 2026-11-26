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
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
} from '../dtos/catalogs.dto';

@ApiTags('Movilidad - Métodos de pago')
@ApiBearerAuth('access-token')
@Controller('mobility/payment-methods')
export class MobilityPaymentMethodsController {
  constructor(private readonly catalogs: MobilityPaymentCatalogsService) {}

  @Get()
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar métodos de pago',
    description:
      'Devuelve los métodos activos. Con incluir_inactivos=true requiere superadministrador',
  })
  @ApiQuery({
    name: 'incluir_inactivos',
    required: false,
    type: Boolean,
  })
  @ApiResponse({ status: 200, description: 'Listado de métodos' })
  findAll(
    @Query('incluir_inactivos') includeInactive: string | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.findMethods(includeInactive === 'true', user);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Crear método de pago' })
  @ApiResponse({ status: 201, description: 'Método creado' })
  create(@Body() dto: CreatePaymentMethodDto, @CurrentUser() user: JwtPayload) {
    return this.catalogs.createMethod(dto, user);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Actualizar método de pago' })
  @ApiParam({ name: 'id', type: String, description: 'UUID del método' })
  @ApiResponse({ status: 200, description: 'Método actualizado' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePaymentMethodDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.updateMethod(id, dto, user);
  }
}
