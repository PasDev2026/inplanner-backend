import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../users/entities/user.entity';
import { MobilityCompanyEntity } from './entities/mobility-company.entity';
import { MobilityLocationEntity } from './entities/mobility-location.entity';
import { MobilityPaymentMethodEntity } from './entities/mobility-payment-method.entity';
import { MobilityPaymentSourceEntity } from './entities/mobility-payment-source.entity';
import { MobilityUserRoleEntity } from './entities/mobility-user-role.entity';
import { TransferPaymentEntity } from './entities/transfer-payment.entity';
import { TransferRequestEntity } from './entities/transfer-request.entity';
import { TransferRequestEventEntity } from './entities/transfer-request-event.entity';
import { TransferRequestFileEntity } from './entities/transfer-request-file.entity';
import { MobilityAdminController } from './controllers/mobility-admin.controller';
import { MobilityCompaniesController } from './controllers/mobility-companies.controller';
import { MobilityLocationsController } from './controllers/mobility-locations.controller';
import { MobilityPaymentMethodsController } from './controllers/mobility-payment-methods.controller';
import { MobilityPaymentSourcesController } from './controllers/mobility-payment-sources.controller';
import { MobilityController } from './controllers/mobility.controller';
import { MOBILITY_COMPANY_REPOSITORY } from './repository/mobility-company-repository.interface';
import { MOBILITY_LOCATION_REPOSITORY } from './repository/mobility-location-repository.interface';
import { MOBILITY_PAYMENT_METHOD_REPOSITORY } from './repository/mobility-payment-method-repository.interface';
import { MOBILITY_PAYMENT_SOURCE_REPOSITORY } from './repository/mobility-payment-source-repository.interface';
import { MOBILITY_USER_REPOSITORY } from './repository/mobility-user-repository.interface';
import { TRANSFER_REQUEST_REPOSITORY } from './repository/transfer-request-repository.interface';
import { MobilityCompanyTypeormRepository } from './persistence/mobility-company.typeorm.repository';
import { MobilityLocationTypeormRepository } from './persistence/mobility-location.typeorm.repository';
import { MobilityPaymentMethodTypeormRepository } from './persistence/mobility-payment-method.typeorm.repository';
import { MobilityPaymentSourceTypeormRepository } from './persistence/mobility-payment-source.typeorm.repository';
import { MobilityUserTypeormRepository } from './persistence/mobility-user.typeorm.repository';
import { TransferRequestTypeormRepository } from './persistence/transfer-request.typeorm.repository';
import { GetMobilityCapabilitiesUseCase } from './use-cases/access/get-mobility-capabilities.use-case';
import { CreateMobilityCompanyUseCase } from './use-cases/companies/create-mobility-company.use-case';
import { FindMobilityCompaniesUseCase } from './use-cases/companies/find-mobility-companies.use-case';
import { LookupRucUseCase } from './use-cases/companies/lookup-ruc.use-case';
import { UpdateMobilityCompanyUseCase } from './use-cases/companies/update-mobility-company.use-case';
import { CreateMobilityLocationUseCase } from './use-cases/locations/create-mobility-location.use-case';
import { FindMobilityLocationsUseCase } from './use-cases/locations/find-mobility-locations.use-case';
import { UpdateMobilityLocationUseCase } from './use-cases/locations/update-mobility-location.use-case';
import { CreatePaymentMethodUseCase } from './use-cases/payment-catalogs/create-payment-method.use-case';
import { CreatePaymentSourceUseCase } from './use-cases/payment-catalogs/create-payment-source.use-case';
import { FindPaymentMethodsUseCase } from './use-cases/payment-catalogs/find-payment-methods.use-case';
import { FindPaymentSourcesUseCase } from './use-cases/payment-catalogs/find-payment-sources.use-case';
import { UpdatePaymentMethodUseCase } from './use-cases/payment-catalogs/update-payment-method.use-case';
import { UpdatePaymentSourceUseCase } from './use-cases/payment-catalogs/update-payment-source.use-case';
import { CreateTransferRequestUseCase } from './use-cases/requests/create-transfer-request.use-case';
import { FindTransferRequestsUseCase } from './use-cases/requests/find-transfer-requests.use-case';
import { FindTransferRequestUseCase } from './use-cases/requests/find-transfer-request.use-case';
import { ApproveTransferRequestUseCase } from './use-cases/requests/approve-transfer-request.use-case';
import { UploadTransferEvidenceUseCase } from './use-cases/requests/upload-transfer-evidence.use-case';
import { RegisterTransferPaymentUseCase } from './use-cases/requests/register-transfer-payment.use-case';
import { GetTransferFileUrlUseCase } from './use-cases/requests/get-transfer-file-url.use-case';
import { FindMobilityUsersUseCase } from './use-cases/admin/find-mobility-users.use-case';
import { AssignMobilityUserUseCase } from './use-cases/admin/assign-mobility-user.use-case';
import { MobilityAccessService } from './services/mobility-access.service';
import { MobilityAdminService } from './services/mobility-admin.service';
import { MobilityCatalogsService } from './services/mobility-catalogs.service';
import { MobilityPaymentCatalogsService } from './services/mobility-payment-catalogs.service';
import { MobilityService } from './services/mobility.service';
import { MobilityStorageService } from './services/mobility-storage.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MobilityCompanyEntity,
      MobilityLocationEntity,
      MobilityPaymentMethodEntity,
      MobilityPaymentSourceEntity,
      MobilityUserRoleEntity,
      TransferRequestEntity,
      TransferRequestFileEntity,
      TransferRequestEventEntity,
      TransferPaymentEntity,
      UserEntity,
    ]),
  ],
  controllers: [
    MobilityController,
    MobilityCompaniesController,
    MobilityLocationsController,
    MobilityPaymentMethodsController,
    MobilityPaymentSourcesController,
    MobilityAdminController,
  ],
  providers: [
    {
      provide: MOBILITY_COMPANY_REPOSITORY,
      useClass: MobilityCompanyTypeormRepository,
    },
    {
      provide: MOBILITY_LOCATION_REPOSITORY,
      useClass: MobilityLocationTypeormRepository,
    },
    {
      provide: MOBILITY_PAYMENT_METHOD_REPOSITORY,
      useClass: MobilityPaymentMethodTypeormRepository,
    },
    {
      provide: MOBILITY_PAYMENT_SOURCE_REPOSITORY,
      useClass: MobilityPaymentSourceTypeormRepository,
    },
    {
      provide: MOBILITY_USER_REPOSITORY,
      useClass: MobilityUserTypeormRepository,
    },
    {
      provide: TRANSFER_REQUEST_REPOSITORY,
      useClass: TransferRequestTypeormRepository,
    },
    GetMobilityCapabilitiesUseCase,
    CreateMobilityCompanyUseCase,
    FindMobilityCompaniesUseCase,
    LookupRucUseCase,
    UpdateMobilityCompanyUseCase,
    CreateMobilityLocationUseCase,
    FindMobilityLocationsUseCase,
    UpdateMobilityLocationUseCase,
    FindPaymentMethodsUseCase,
    CreatePaymentMethodUseCase,
    UpdatePaymentMethodUseCase,
    FindPaymentSourcesUseCase,
    CreatePaymentSourceUseCase,
    UpdatePaymentSourceUseCase,
    CreateTransferRequestUseCase,
    FindTransferRequestsUseCase,
    FindTransferRequestUseCase,
    ApproveTransferRequestUseCase,
    UploadTransferEvidenceUseCase,
    RegisterTransferPaymentUseCase,
    GetTransferFileUrlUseCase,
    FindMobilityUsersUseCase,
    AssignMobilityUserUseCase,
    MobilityAccessService,
    MobilityCatalogsService,
    MobilityPaymentCatalogsService,
    MobilityStorageService,
    MobilityService,
    MobilityAdminService,
  ],
  exports: [MobilityAccessService],
})
export class MobilityModule {}
