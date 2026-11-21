export interface TrashDeletedByDto {
  id: string | null;
  name: string | null;
}

export class TrashResponseDto {
  type: 'folder' | 'document';
  id: string;
  name: string;
  path: string;
  privacyLevel: number;
  batchId: string | null;
  deletedAt: Date;
  deletedBy: TrashDeletedByDto | null;
  foldersCount: number;
  documentsCount: number;
}
