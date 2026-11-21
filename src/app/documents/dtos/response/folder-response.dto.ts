import { DocumentFolderEntity } from '../../entities/document-folder.entity';
import {
  PRIVACY_LABELS,
  getUserDisplayName,
} from '../../utils/document-file.util';

export interface FolderOwnerDto {
  id: string;
  name: string;
}

export interface FolderMentionedUserDto {
  id: string;
  name: string;
}

export interface FolderResponseOptions {
  canEdit: boolean;
  documentsCount?: number;
  childrenCount?: number;
  mentionedUsers?: FolderMentionedUserDto[];
}

export class FolderResponseDto {
  id: string;
  name: string;
  parentId: string | null;
  rootFolderId: string | null;
  privacyLevel: number;
  privacyLabel: string;
  owner: FolderOwnerDto | null;
  areaId: number | null;
  areaName: string | null;
  sedeId: string | null;
  canEdit: boolean;
  documentsCount?: number;
  childrenCount?: number;
  mentionedUsers?: FolderMentionedUserDto[];
  breadcrumb?: { id: string; name: string }[];
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(
    entity: DocumentFolderEntity,
    options: FolderResponseOptions,
  ): FolderResponseDto {
    const dto = new FolderResponseDto();
    dto.id = entity.id_folder;
    dto.name = entity.name;
    dto.parentId = entity.parent_id;
    dto.rootFolderId = entity.root_folder_id;
    dto.privacyLevel = entity.privacy_level;
    dto.privacyLabel = PRIVACY_LABELS[entity.privacy_level] ?? 'Público';
    dto.owner = entity.owner
      ? {
          id: entity.owner.id_user,
          name: getUserDisplayName(entity.owner),
        }
      : null;
    dto.areaId = entity.area_id;
    dto.areaName = entity.area?.nombre_area ?? null;
    dto.sedeId = entity.sede_id;
    dto.canEdit = options.canEdit;
    dto.documentsCount = options.documentsCount;
    dto.childrenCount = options.childrenCount;
    dto.mentionedUsers = options.mentionedUsers;
    dto.createdAt = entity.created_at;
    dto.updatedAt = entity.updated_at;
    return dto;
  }
}
