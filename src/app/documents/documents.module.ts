import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AreaEntity } from '../areas/entities/area.entity';
import { UserEntity } from '../users/entities/user.entity';
import { DocumentFolderEntity } from './entities/document-folder.entity';
import { DocumentFolderMemberEntity } from './entities/document-folder-member.entity';
import { DocumentEntity } from './entities/document.entity';
import { DocumentPermissionEntity } from './entities/document-permission.entity';
import { DOCUMENT_ACCESS_RESOLVER } from '../../common/interfaces/document-access-resolver.interface';
import { DocumentAccessGuard } from '../../common/guards/document-access.guard';
import { DocumentAccessService } from './document-access.service';
import { DocumentVisibilityService } from './document-visibility.service';
import { DocumentFolderPrivacyService } from './document-folder-privacy.service';
import { DocumentStorageService } from './document-storage.service';
import { DOCUMENT_FOLDER_REPOSITORY } from './repository/document-folder-repository.interface';
import { DOCUMENT_FOLDER_MEMBER_REPOSITORY } from './repository/document-folder-member-repository.interface';
import { DOCUMENT_PERMISSION_REPOSITORY } from './repository/document-permission-repository.interface';
import { DOCUMENT_REPOSITORY } from './repository/document-repository.interface';
import { DOCUMENT_USER_REPOSITORY } from './repository/document-user-repository.interface';
import { DocumentFolderTypeormRepository } from './persistence/document-folder.typeorm.repository';
import { DocumentFolderMemberTypeormRepository } from './persistence/document-folder-member.typeorm.repository';
import { DocumentPermissionTypeormRepository } from './persistence/document-permission.typeorm.repository';
import { DocumentTypeormRepository } from './persistence/document.typeorm.repository';
import { DocumentUserTypeormRepository } from './persistence/document-user.typeorm.repository';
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
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentFolderEntity,
      DocumentFolderMemberEntity,
      DocumentEntity,
      DocumentPermissionEntity,
      UserEntity,
      AreaEntity,
    ]),
  ],
  controllers: [DocumentsController],
  providers: [
    {
      provide: DOCUMENT_FOLDER_REPOSITORY,
      useClass: DocumentFolderTypeormRepository,
    },
    {
      provide: DOCUMENT_FOLDER_MEMBER_REPOSITORY,
      useClass: DocumentFolderMemberTypeormRepository,
    },
    {
      provide: DOCUMENT_REPOSITORY,
      useClass: DocumentTypeormRepository,
    },
    {
      provide: DOCUMENT_PERMISSION_REPOSITORY,
      useClass: DocumentPermissionTypeormRepository,
    },
    {
      provide: DOCUMENT_USER_REPOSITORY,
      useClass: DocumentUserTypeormRepository,
    },
    DocumentAccessService,
    {
      provide: DOCUMENT_ACCESS_RESOLVER,
      useExisting: DocumentAccessService,
    },
    DocumentAccessGuard,
    DocumentVisibilityService,
    DocumentFolderPrivacyService,
    DocumentStorageService,
    CreateFolderUseCase,
    FindFolderTreeUseCase,
    FindFolderUseCase,
    UpdateFolderUseCase,
    DeleteFolderUseCase,
    GetDeleteImpactUseCase,
    UploadDocumentUseCase,
    FindDocumentsUseCase,
    FindDocumentUseCase,
    UpdateDocumentUseCase,
    DeleteDocumentUseCase,
    GetDocumentUrlUseCase,
    FindDocumentUsersUseCase,
    ListTrashUseCase,
    RestoreDocumentUseCase,
    RestoreFolderUseCase,
    ListPermissionsUseCase,
    SetPermissionUseCase,
    RemovePermissionUseCase,
    DocumentsService,
  ],
  exports: [
    DocumentAccessService,
    DocumentVisibilityService,
    DocumentStorageService,
  ],
})
export class DocumentsModule {}
