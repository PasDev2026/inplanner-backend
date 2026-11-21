import type {
  DocumentPermissionEntity,
  DocumentPermissionLevel,
} from '../../entities/document-permission.entity';
import type { EffectivePermissionRecord } from '../../repository/document-permission-repository.interface';
import { getUserDisplayName } from '../../utils/document-file.util';

export class PermissionResponseDto {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  permission: DocumentPermissionLevel;
  isDefault: boolean;
  grantedAt: Date | null;
  grantedBy: { id: string; name: string } | null;

  static fromEntity(entity: DocumentPermissionEntity): PermissionResponseDto {
    const dto = new PermissionResponseDto();
    dto.id = entity.id_permission;
    dto.userId = entity.user_id;
    dto.name = entity.user ? getUserDisplayName(entity.user) : '';
    dto.email = entity.user?.email ?? null;
    dto.permission = entity.permission;
    dto.isDefault = false;
    dto.grantedAt = entity.updated_at;
    dto.grantedBy = entity.granted_by
      ? {
          id: entity.granted_by.id_user,
          name: getUserDisplayName(entity.granted_by),
        }
      : null;
    return dto;
  }

  static fromEffective(
    record: EffectivePermissionRecord,
  ): PermissionResponseDto {
    if (record.permission) {
      const dto = this.fromEntity(record.permission);
      dto.userId = record.user.id_user;
      dto.name = getUserDisplayName(record.user);
      dto.email = record.user.email ?? null;
      return dto;
    }

    const dto = new PermissionResponseDto();
    dto.id = record.user.id_user;
    dto.userId = record.user.id_user;
    dto.name = getUserDisplayName(record.user);
    dto.email = record.user.email ?? null;
    dto.permission = 'VIEWER';
    dto.isDefault = true;
    dto.grantedAt = null;
    dto.grantedBy = null;
    return dto;
  }
}
