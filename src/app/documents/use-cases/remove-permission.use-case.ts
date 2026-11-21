import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventsService } from '../../../modules/events/events.service';
import {
  DOCUMENT_PERMISSION_REPOSITORY,
  type IDocumentPermissionRepository,
} from '../repository/document-permission-repository.interface';
import {
  DOCUMENT_USER_REPOSITORY,
  type IDocumentUserRepository,
} from '../repository/document-user-repository.interface';

@Injectable()
export class RemovePermissionUseCase {
  constructor(
    @Inject(DOCUMENT_PERMISSION_REPOSITORY)
    private readonly permissionRepo: IDocumentPermissionRepository,
    @Inject(DOCUMENT_USER_REPOSITORY)
    private readonly userRepo: IDocumentUserRepository,
    private readonly events: EventsService,
  ) {}

  async execute(userId: string): Promise<void> {
    const user = await this.userRepo.findByIdWithArea(userId);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    await this.permissionRepo.deleteByUserId(userId);
    this.events.emitDocumentAccessChanged(userId, 'VIEWER');
  }
}
