import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentDocumentAccess } from '../../common/decorators/current-document-access.decorator';
import { RequireDocumentAccess } from '../../common/decorators/require-document-access.decorator';
import { DocumentAccessGuard } from '../../common/guards/document-access.guard';
import { Role } from '../../common/enums/role.enum';
import { MulterExceptionFilter } from '../../common/filters/multer-exception.filter';
import type { DocumentAccess } from '../../common/interfaces/document-access.interface';
import type { JwtPayload } from '../auth/interfaces/auth-types';
import { DocumentsService } from './documents.service';
import { CreateFolderDto } from './dtos/create-folder.dto';
import { UpdateFolderDto } from './dtos/update-folder.dto';
import { QueryDocumentDto } from './dtos/query-document.dto';
import { UpdateDocumentDto } from './dtos/update-document.dto';
import { QueryDocumentUserDto } from './dtos/query-document-user.dto';
import { QueryPermissionDto } from './dtos/query-permission.dto';
import { SetPermissionDto } from './dtos/set-permission.dto';
import { QueryTrashDto } from './dtos/query-trash.dto';
import { RestoreFolderDto } from './dtos/restore-folder.dto';
import { DOCUMENT_MAX_FILE_SIZE } from './documents.constants';

@ApiTags('Documentos')
@ApiBearerAuth('access-token')
@Controller('documents')
@UseGuards(DocumentAccessGuard)
@UseFilters(MulterExceptionFilter)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('access')
  @ApiOperation({
    summary: 'Obtener acceso al módulo Documentos',
    description:
      'Devuelve el nivel global del usuario, su área y su sede activa',
  })
  @ApiResponse({ status: 200, description: 'Acceso resuelto' })
  getAccess(@CurrentDocumentAccess() access: DocumentAccess) {
    return access;
  }

  @Get('folders/tree')
  @RequireDocumentAccess('VIEW')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Árbol de carpetas visibles',
    description:
      'Devuelve las carpetas raíz visibles y sus subcarpetas heredadas',
  })
  @ApiResponse({ status: 200, description: 'Árbol de carpetas' })
  getTree(
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.getTree(user, access);
  }

  @Get('folders/:id/delete-impact')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Impacto de eliminar una carpeta',
    description: 'Devuelve cuántas carpetas y documentos se eliminarán',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la carpeta' })
  @ApiResponse({ status: 200, description: 'Impacto calculado' })
  getDeleteImpact(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.getDeleteImpact(id, user, access);
  }

  @Get('folders/:id')
  @RequireDocumentAccess('VIEW')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Detalle de carpeta',
    description: 'Devuelve la carpeta, su breadcrumb y sus contadores',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la carpeta' })
  @ApiResponse({ status: 200, description: 'Carpeta encontrada' })
  @ApiResponse({
    status: 404,
    description: 'Carpeta no encontrada o no visible',
  })
  getFolder(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.getFolder(id, user, access);
  }

  @Post('folders')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Crear carpeta',
    description:
      'Crea una carpeta raíz con privacidad o una subcarpeta que hereda la privacidad',
  })
  @ApiResponse({ status: 201, description: 'Carpeta creada' })
  @ApiResponse({ status: 409, description: 'Carpeta duplicada' })
  createFolder(
    @Body() dto: CreateFolderDto,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.createFolder(dto, user, access);
  }

  @Patch('folders/:id')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Actualizar carpeta',
    description: 'Renombra, mueve o cambia la privacidad de una carpeta',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la carpeta' })
  @ApiResponse({ status: 200, description: 'Carpeta actualizada' })
  updateFolder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFolderDto,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.updateFolder(id, dto, user, access);
  }

  @Delete('folders/:id')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Eliminar carpeta',
    description:
      'Aplica soft delete a la carpeta, sus subcarpetas y sus documentos',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la carpeta' })
  @ApiResponse({ status: 200, description: 'Carpeta eliminada lógicamente' })
  deleteFolder(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.deleteFolder(id, user, access);
  }

  @Get('users')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Buscar usuarios para mencionar',
    description: 'Busca usuarios activos para la privacidad "Solo mencionados"',
  })
  @ApiResponse({ status: 200, description: 'Usuarios encontrados' })
  findUsers(@Query() query: QueryDocumentUserDto) {
    return this.documentsService.findUsers(query);
  }

  @Get('trash')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar papelera',
    description: 'Lista carpetas y documentos eliminados visibles',
  })
  @ApiResponse({ status: 200, description: 'Papelera paginada' })
  listTrash(
    @Query() query: QueryTrashDto,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.listTrash(query, user, access);
  }

  @Get('permissions')
  @Roles(Role.SUPER_ADMINISTRADOR)
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar permisos de Documentos',
    description: 'Lista los permisos globales asignados',
  })
  @ApiResponse({ status: 200, description: 'Permisos paginados' })
  listPermissions(@Query() query: QueryPermissionDto) {
    return this.documentsService.listPermissions(query);
  }

  @Put('permissions/:userId')
  @Roles(Role.SUPER_ADMINISTRADOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Asignar permiso de Documentos',
    description: 'Asigna VIEWER, EDITOR o NONE a un usuario',
  })
  @ApiParam({ name: 'userId', type: String, description: 'UUID del usuario' })
  @ApiResponse({ status: 200, description: 'Permiso actualizado' })
  setPermission(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: SetPermissionDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.documentsService.setPermission(userId, dto, actor);
  }

  @Delete('permissions/:userId')
  @Roles(Role.SUPER_ADMINISTRADOR)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Restablecer permiso de Documentos',
    description:
      'Elimina la fila y devuelve al usuario al valor por defecto (VIEWER)',
  })
  @ApiParam({ name: 'userId', type: String, description: 'UUID del usuario' })
  @ApiResponse({ status: 200, description: 'Permiso restablecido' })
  resetPermission(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.documentsService.resetPermission(userId);
  }

  @Get()
  @RequireDocumentAccess('VIEW')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Listar documentos',
    description: 'Lista o busca documentos dentro de las carpetas visibles',
  })
  @ApiResponse({ status: 200, description: 'Documentos paginados' })
  findAll(
    @Query() query: QueryDocumentDto,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.findAll(query, user, access);
  }

  @Post()
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'folderId'],
      properties: {
        folderId: { type: 'string', format: 'uuid' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({
    summary: 'Subir documento',
    description: 'Sube un archivo a una carpeta visible y editable del usuario',
  })
  @ApiResponse({ status: 201, description: 'Documento subido' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: DOCUMENT_MAX_FILE_SIZE },
    }),
  )
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('folderId') folderId: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    if (!file) {
      throw new BadRequestException('Archivo requerido');
    }
    return this.documentsService.upload(file, folderId, user, access);
  }

  @Get(':id/url')
  @RequireDocumentAccess('VIEW')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'URL firmada del documento',
    description:
      'Genera una URL temporal para previsualizar o descargar el documento',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID del documento' })
  @ApiResponse({ status: 200, description: 'URL firmada' })
  getUrl(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('mode') mode: 'preview' | 'download' | undefined,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.getUrl(
      id,
      mode === 'preview' ? 'preview' : 'download',
      user,
      access,
    );
  }

  @Post(':id/restore')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Restaurar documento',
    description: 'Restaura un documento desde la papelera',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID del documento' })
  @ApiResponse({ status: 200, description: 'Documento restaurado' })
  restoreDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.restoreDocument(id, user, access);
  }

  @Post('folders/:id/restore')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Restaurar carpeta',
    description: 'Restaura una carpeta y toda su rama desde la papelera',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID de la carpeta' })
  @ApiResponse({ status: 200, description: 'Carpeta restaurada' })
  restoreFolder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RestoreFolderDto,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.restoreFolder(id, dto, user, access);
  }

  @Get(':id')
  @RequireDocumentAccess('VIEW')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener documento',
    description: 'Devuelve los metadatos de un documento visible',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID del documento' })
  @ApiResponse({ status: 200, description: 'Documento encontrado' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.findOne(id, user, access);
  }

  @Patch(':id')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Actualizar documento',
    description: 'Renombra o mueve un documento',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID del documento' })
  @ApiResponse({ status: 200, description: 'Documento actualizado' })
  updateDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentDto,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.updateDocument(id, dto, user, access);
  }

  @Delete(':id')
  @RequireDocumentAccess('EDIT')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Eliminar documento',
    description: 'Aplica soft delete al documento',
  })
  @ApiParam({ name: 'id', type: String, description: 'UUID del documento' })
  @ApiResponse({ status: 200, description: 'Documento eliminado' })
  deleteDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @CurrentDocumentAccess() access: DocumentAccess,
  ) {
    return this.documentsService.deleteDocument(id, user, access);
  }
}
