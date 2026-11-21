import type { DocumentAccessLevel } from '../../../../common/interfaces/document-access.interface';

export class AccessResponseDto {
  level: DocumentAccessLevel;
  canView: boolean;
  canEdit: boolean;
  canCreateRootFolder: boolean;
  canManagePermissions: boolean;
  areaId: number | null;
  areaName: string | null;
  activeSedeId: string | null;
}
