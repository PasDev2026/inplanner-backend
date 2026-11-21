import { UserEntity } from '../../../users/entities/user.entity';
import { getUserDisplayName } from '../../utils/document-file.util';

export class DocumentUserResponseDto {
  id: string;
  name: string;
  areaId: number | null;
  areaName: string | null;
  sedeId: string | null;

  static fromEntity(entity: UserEntity): DocumentUserResponseDto {
    const dto = new DocumentUserResponseDto();
    dto.id = entity.id_user;
    dto.name = getUserDisplayName(entity);
    dto.areaId = entity.area?.id_area ?? null;
    dto.areaName = entity.area?.nombre_area ?? null;
    dto.sedeId = entity.sede_id ?? null;
    return dto;
  }
}
