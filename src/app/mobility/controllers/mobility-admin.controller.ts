import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { MobilityAdminService } from '../services/mobility-admin.service';
import {
  AssignMobilityUserDto,
  QueryMobilityUserDto,
} from '../dtos/mobility-user.dto';

@ApiTags('Movilidad - Administración')
@ApiBearerAuth('access-token')
@Controller('mobility/admin')
export class MobilityAdminController {
  constructor(private readonly admin: MobilityAdminService) {}

  @Get('users')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar usuarios con datos de movilidad',
    description: 'Jefe, empresa y roles locales. Solo superadministrador',
  })
  @ApiResponse({ status: 200, description: 'Listado paginado de usuarios' })
  findUsers(
    @Query() query: QueryMobilityUserDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.admin.findUsers(query, user);
  }

  @Patch('users/:id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Asignar jefe, empresa y roles de movilidad',
    description:
      'Reemplaza la configuración de movilidad del usuario. Enviar null para desasignar',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID del usuario' })
  @ApiResponse({ status: 200, description: 'Usuario actualizado' })
  assignUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignMobilityUserDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.admin.assignUser(id, dto, user);
  }
}
