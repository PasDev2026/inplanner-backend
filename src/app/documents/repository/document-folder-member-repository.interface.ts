import { InjectionToken } from '@nestjs/common';
import { DocumentFolderMemberEntity } from '../entities/document-folder-member.entity';

export const DOCUMENT_FOLDER_MEMBER_REPOSITORY =
  'DOCUMENT_FOLDER_MEMBER_REPOSITORY' as InjectionToken;

export interface IDocumentFolderMemberRepository {
  exists(folderId: string, userId: string): Promise<boolean>;

  findUserIds(folderId: string): Promise<string[]>;

  findWithUsers(folderId: string): Promise<DocumentFolderMemberEntity[]>;

  replace(folderId: string, userIds: string[], actorId: string): Promise<void>;

  deleteByFolder(folderId: string): Promise<void>;
}
