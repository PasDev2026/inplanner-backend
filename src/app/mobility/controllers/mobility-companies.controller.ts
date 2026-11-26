import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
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
import type { Request } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { MobilityCatalogsService } from '../services/mobility-catalogs.service';
import {
  CreateMobilityCompanyDto,
  UpdateMobilityCompanyDto,
} from '../dtos/catalogs.dto';

@ApiTags('Movilidad - Empresas')
@ApiBearerAuth('access-token')
@Controller('mobility/companies')
export class MobilityCompaniesController {
  constructor(private readonly catalogs: MobilityCatalogsService) {}

  @Get()
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar empresas',
    description:
      'Devuelve las empresas activas. Con incluir_inactivos=true requiere rol de administración',
  })
  @ApiQuery({
    name: 'incluir_inactivos',
    required: false,
    type: Boolean,
    description: 'Incluye empresas inactivas (solo administradores)',
  })
  @ApiResponse({ status: 200, description: 'Listado de empresas' })
  findAll(
    @Query('incluir_inactivos') includeInactive: string | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.findCompanies(includeInactive === 'true', user);
  }

  @Get('ruc/:ruc')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Consultar razón social por RUC',
    description:
      'Proxy al centralizado. Solo administradores del módulo. Si SUNAT falla, permite registrar la empresa manualmente',
  })
  @ApiParam({ name: 'ruc', description: 'RUC de 11 dígitos' })
  @ApiResponse({ status: 200, description: 'Datos de la empresa en SUNAT' })
  @ApiResponse({ status: 404, description: 'RUC no encontrado en SUNAT' })
  lookupRuc(
    @Param('ruc') ruc: string,
    @Req() req: Request,
    @CurrentUser() user: JwtPayload,
  ) {
    const token = req.headers.authorization?.split(' ')[1] ?? '';
    return this.catalogs.lookupRuc(ruc, token, user);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Crear empresa' })
  @ApiResponse({ status: 201, description: 'Empresa creada' })
  create(
    @Body() dto: CreateMobilityCompanyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.createCompany(dto, user);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Actualizar empresa' })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la empresa' })
  @ApiResponse({ status: 200, description: 'Empresa actualizada' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMobilityCompanyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.catalogs.updateCompany(id, dto, user);
  }
}
