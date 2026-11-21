import { Injectable } from '@nestjs/common';
import type { JwtPayload } from '../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../common/interfaces/document-access.interface';
import { CreateFolderDto } from './dtos/create-folder.dto';
import { UpdateFolderDto } from './dtos/update-folder.dto';
import { QueryDocumentDto } from './dtos/query-document.dto';
import { UpdateDocumentDto } from './dtos/update-document.dto';
import { QueryDocumentUserDto } from './dtos/query-document-user.dto';
import { QueryPermissionDto } from './dtos/query-permission.dto';
import { SetPermissionDto } from './dtos/set-permission.dto';
import { QueryTrashDto } from './dtos/query-trash.dto';
import { RestoreFolderDto } from './dtos/restore-folder.dto';
import { FolderResponseDto } from './dtos/response/folder-response.dto';
import { FolderTreeResponseDto } from './dtos/response/folder-tree-response.dto';
import { DocumentResponseDto } from './dtos/response/document-response.dto';
import { DocumentUserResponseDto } from './dtos/response/document-user-response.dto';
import { PermissionResponseDto } from './dtos/response/permission-response.dto';
import { TrashResponseDto } from './dtos/response/trash-response.dto';
import { PaginatedResult } from '../../common/interfaces/pagination.interface';
import { CreateFolderUseCase } from './use-cases/create-folder.use-case';
import { FindFolderTreeUseCase } from './use-cases/find-folder-tree.use-case';
import { FindFolderUseCase } from './use-cases/find-folder.use-case';
import { UpdateFolderUseCase } from './use-cases/update-folder.use-case';
import { DeleteFolderUseCase } from './use-cases/delete-folder.use-case';
import { GetDeleteImpactUseCase } from './use-cases/get-delete-impact.use-case';
import { UploadDocumentUseCase } from './use-cases/upload-document.use-case';
import { FindDocumentsUseCase } from './use-cases/find-documents.use-case';
import { FindDocumentUseCase } from './use-cases/find-document.use-case';
import { UpdateDocumentUseCase } from './use-cases/update-document.use-case';
import { DeleteDocumentUseCase } from './use-cases/delete-document.use-case';
import { GetDocumentUrlUseCase } from './use-cases/get-document-url.use-case';
import { FindDocumentUsersUseCase } from './use-cases/find-document-users.use-case';
import { ListTrashUseCase } from './use-cases/list-trash.use-case';
import { RestoreDocumentUseCase } from './use-cases/restore-document.use-case';
import { RestoreFolderUseCase } from './use-cases/restore-folder.use-case';
import { ListPermissionsUseCase } from './use-cases/list-permissions.use-case';
import { SetPermissionUseCase } from './use-cases/set-permission.use-case';
import { RemovePermissionUseCase } from './use-cases/remove-permission.use-case';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly createFolderUseCase: CreateFolderUseCase,
    private readonly findFolderTreeUseCase: FindFolderTreeUseCase,
    private readonly findFolderUseCase: FindFolderUseCase,
    private readonly updateFolderUseCase: UpdateFolderUseCase,
    private readonly deleteFolderUseCase: DeleteFolderUseCase,
    private readonly getDeleteImpactUseCase: GetDeleteImpactUseCase,
    private readonly uploadDocumentUseCase: UploadDocumentUseCase,
    private readonly findDocumentsUseCase: FindDocumentsUseCase,
    private readonly findDocumentUseCase: FindDocumentUseCase,
    private readonly updateDocumentUseCase: UpdateDocumentUseCase,
    private readonly deleteDocumentUseCase: DeleteDocumentUseCase,
    private readonly getDocumentUrlUseCase: GetDocumentUrlUseCase,
    private readonly findDocumentUsersUseCase: FindDocumentUsersUseCase,
    private readonly listTrashUseCase: ListTrashUseCase,
    private readonly restoreDocumentUseCase: RestoreDocumentUseCase,
    private readonly restoreFolderUseCase: RestoreFolderUseCase,
    private readonly listPermissionsUseCase: ListPermissionsUseCase,
    private readonly setPermissionUseCase: SetPermissionUseCase,
    private readonly removePermissionUseCase: RemovePermissionUseCase,
  ) {}

  getTree(
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderTreeResponseDto[]> {
    return this.findFolderTreeUseCase.execute(user, access);
  }

  getFolder(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    return this.findFolderUseCase.execute(id, user, access);
  }

  createFolder(
    dto: CreateFolderDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    return this.createFolderUseCase.execute(dto, user, access);
  }

  updateFolder(
    id: string,
    dto: UpdateFolderDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<FolderResponseDto> {
    return this.updateFolderUseCase.execute(id, dto, user, access);
  }

  deleteFolder(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{
    foldersDeleted: number;
    documentsDeleted: number;
    batchId: string;
  }> {
    return this.deleteFolderUseCase.execute(id, user, access);
  }

  getDeleteImpact(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{ folders: number; documents: number }> {
    return this.getDeleteImpactUseCase.execute(id, user, access);
  }

  findAll(
    query: QueryDocumentDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<PaginatedResult<DocumentResponseDto>> {
    return this.findDocumentsUseCase.execute(query, user, access);
  }

  findOne(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentResponseDto> {
    return this.findDocumentUseCase.execute(id, user, access);
  }

  upload(
    file: Express.Multer.File,
    folderId: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentResponseDto> {
    return this.uploadDocumentUseCase.execute(file, folderId, user, access);
  }

  updateDocument(
    id: string,
    dto: UpdateDocumentDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<DocumentResponseDto> {
    return this.updateDocumentUseCase.execute(id, dto, user, access);
  }

  deleteDocument(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{ id: string; deletedAt: Date; batchId: string }> {
    return this.deleteDocumentUseCase.execute(id, user, access);
  }

  getUrl(
    id: string,
    mode: 'preview' | 'download',
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{
    url: string;
    expiresInSeconds: number;
    fileName: string;
    mimeType: string;
  }> {
    return this.getDocumentUrlUseCase.execute(id, mode, user, access);
  }

  findUsers(query: QueryDocumentUserDto): Promise<DocumentUserResponseDto[]> {
    return this.findDocumentUsersUseCase.execute(query);
  }

  listTrash(
    query: QueryTrashDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<PaginatedResult<TrashResponseDto>> {
    return this.listTrashUseCase.execute(query, user, access);
  }

  restoreDocument(
    id: string,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{ id: string; restoredAt: Date }> {
    return this.restoreDocumentUseCase.execute(id, user, access);
  }

  restoreFolder(
    id: string,
    dto: RestoreFolderDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<{
    batchId: string;
    foldersRestored: number;
    documentsRestored: number;
  }> {
    return this.restoreFolderUseCase.execute(id, dto, user, access);
  }

  listPermissions(
    query: QueryPermissionDto,
  ): Promise<PaginatedResult<PermissionResponseDto>> {
    return this.listPermissionsUseCase.execute(query);
  }

  setPermission(
    userId: string,
    dto: SetPermissionDto,
    actor: JwtPayload,
  ): Promise<PermissionResponseDto> {
    return this.setPermissionUseCase.execute(userId, dto, actor);
  }

  resetPermission(userId: string): Promise<void> {
    return this.removePermissionUseCase.execute(userId);
  }
}
