import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFiles,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { MulterExceptionFilter } from '../../../common/filters/multer-exception.filter';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { MobilityService } from '../services/mobility.service';
import {
  ApprovalDto,
  CreateTransferRequestDto,
  EvidenceDto,
  PaymentDto,
  QueryTransferRequestDto,
} from '../dtos/transfer-request.dto';
import { MOBILITY_MAX_FILE_SIZE } from '../domain/mobility.enums';

@ApiTags('Movilidad')
@ApiBearerAuth('access-token')
@Controller('mobility')
export class MobilityController {
  constructor(private readonly mobility: MobilityService) {}

  @Get('me')
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Capacidades del usuario en el módulo de movilidad',
    description:
      'Devuelve empresa, jefatura, roles locales, ubicaciones activas y si puede crear solicitudes',
  })
  @ApiResponse({ status: 200, description: 'Capacidades resueltas' })
  getMe(@CurrentUser() user: JwtPayload) {
    return this.mobility.getMe(user);
  }

  @Get('requests')
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar solicitudes de traslado',
    description:
      'Listado paginado y filtrado según el alcance: mine, approvals, finance o all',
  })
  @ApiResponse({ status: 200, description: 'Listado paginado' })
  findAll(
    @Query() query: QueryTransferRequestDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.findAll(query, user);
  }

  @Post('requests')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Crear solicitud de traslado',
    description:
      'Registra la solicitud con monto aproximado y la deja pendiente de jefatura',
  })
  @ApiResponse({ status: 201, description: 'Solicitud creada' })
  create(
    @Body() dto: CreateTransferRequestDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.create(dto, user);
  }

  @Get('requests/:id')
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({ summary: 'Obtener detalle de una solicitud' })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la solicitud' })
  @ApiResponse({ status: 200, description: 'Detalle de la solicitud' })
  @ApiResponse({ status: 404, description: 'Solicitud no encontrada' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.findOne(id, user);
  }

  @Post('requests/:id/approvals')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Aprobar o rechazar una solicitud',
    description:
      'El nivel se deduce del estado actual: jefatura o Finanzas. El rechazo exige comentario',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la solicitud' })
  @ApiResponse({ status: 201, description: 'Solicitud actualizada' })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApprovalDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.approve(id, dto, user);
  }

  @Post('requests/:id/evidence')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseFilters(MulterExceptionFilter)
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      storage: memoryStorage(),
      limits: { fileSize: MOBILITY_MAX_FILE_SIZE },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        final_amount: { type: 'number', example: 42.8 },
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['final_amount', 'files'],
    },
  })
  @ApiOperation({
    summary: 'Cargar sustento del viaje',
    description:
      'Solo cuando la solicitud está en estado OK. Adjunta evidencia y monto final',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la solicitud' })
  @ApiResponse({ status: 201, description: 'Sustento cargado' })
  uploadEvidence(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EvidenceDto,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.uploadEvidence(id, dto.final_amount, files, user);
  }

  @Post('requests/:id/payment')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseFilters(MulterExceptionFilter)
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      storage: memoryStorage(),
      limits: { fileSize: MOBILITY_MAX_FILE_SIZE },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        method: { type: 'string', enum: ['TRANSFERENCIA', 'EFECTIVO'] },
        origin: { type: 'string', enum: ['BCP', 'BBVA', 'PROFORMA'] },
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
      required: ['method'],
    },
  })
  @ApiOperation({
    summary: 'Registrar pago',
    description:
      'Solo Finanzas. La transferencia exige origen y sustento; el efectivo no lleva ninguno',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la solicitud' })
  @ApiResponse({ status: 201, description: 'Pago registrado' })
  registerPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PaymentDto,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.registerPayment(
      id,
      dto.method,
      dto.origin,
      files,
      user,
    );
  }

  @Get('requests/:id/files/:fileId/url')
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener URL firmada de un archivo',
    description: 'Genera una URL temporal para previsualizar o descargar',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la solicitud' })
  @ApiParam({ name: 'fileId', type: String, description: 'UUID del archivo' })
  @ApiQuery({
    name: 'mode',
    required: false,
    enum: ['preview', 'download'],
    description: 'Modo de la URL firmada',
  })
  @ApiResponse({ status: 200, description: 'URL firmada' })
  getFileUrl(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Query('mode') mode: string | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.mobility.getFileUrl(
      id,
      fileId,
      mode === 'download' ? 'download' : 'preview',
      user,
    );
  }
}
