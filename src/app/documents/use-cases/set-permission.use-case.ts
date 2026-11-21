import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import { EventsService } from '../../../modules/events/events.service';
import { SetPermissionDto } from '../dtos/set-permission.dto';
import { PermissionResponseDto } from '../dtos/response/permission-response.dto';
import {
  DOCUMENT_PERMISSION_REPOSITORY,
  type IDocumentPermissionRepository,
} from '../repository/document-permission-repository.interface';
import {
  DOCUMENT_USER_REPOSITORY,
  type IDocumentUserRepository,
} from '../repository/document-user-repository.interface';

@Injectable()
export class SetPermissionUseCase {
  constructor(
    @Inject(DOCUMENT_PERMISSION_REPOSITORY)
    private readonly permissionRepo: IDocumentPermissionRepository,
    @Inject(DOCUMENT_USER_REPOSITORY)
    private readonly userRepo: IDocumentUserRepository,
    private readonly events: EventsService,
  ) {}

  async execute(
    userId: string,
    dto: SetPermissionDto,
    actor: JwtPayload,
  ): Promise<PermissionResponseDto> {
    const user = await this.userRepo.findActiveById(userId);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado o inactivo');
    }

    let permission = await this.permissionRepo.findByUserId(userId);

    if (!permission) {
      permission = this.permissionRepo.create({
        user_id: userId,
        permission: dto.permission,
        granted_by_id: actor.sub,
      });
    } else {
      permission.permission = dto.permission;
      permission.granted_by_id = actor.sub;
    }

    const saved = await this.permissionRepo.save(permission);
    const loaded = await this.permissionRepo.findByIdWithRelations(
      saved.id_permission,
    );

    if (!loaded) {
      throw new BadRequestException('No se pudo guardar el permiso');
    }

    this.events.emitDocumentAccessChanged(userId, dto.permission);

    return PermissionResponseDto.fromEntity(loaded);
  }
}
