export type DocumentAccessLevel = 'VIEWER' | 'EDITOR' | 'NONE';

export interface DocumentAccess {
  level: DocumentAccessLevel;
  canView: boolean;
  canEdit: boolean;
  canCreateRootFolder: boolean;
  canManagePermissions: boolean;
  areaId: number | null;
  areaName: string | null;
  activeSedeId: string | null;
}
