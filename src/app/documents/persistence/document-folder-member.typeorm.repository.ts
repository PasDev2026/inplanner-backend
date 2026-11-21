import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DocumentFolderMemberEntity } from '../entities/document-folder-member.entity';
import type { IDocumentFolderMemberRepository } from '../repository/document-folder-member-repository.interface';

@Injectable()
export class DocumentFolderMemberTypeormRepository implements IDocumentFolderMemberRepository {
  constructor(
    @InjectRepository(DocumentFolderMemberEntity)
    private readonly repo: Repository<DocumentFolderMemberEntity>,
  ) {}

  async exists(folderId: string, userId: string): Promise<boolean> {
    const member = await this.repo.findOne({
      select: { id_member: true },
      where: { folder_id: folderId, user_id: userId },
    });
    return Boolean(member);
  }

  async findUserIds(folderId: string): Promise<string[]> {
    const members = await this.repo.find({
      select: { user_id: true },
      where: { folder_id: folderId },
    });
    return members.map((member) => member.user_id);
  }

  async findWithUsers(folderId: string): Promise<DocumentFolderMemberEntity[]> {
    return this.repo.find({
      where: { folder_id: folderId },
      relations: { user: true },
      order: { created_at: 'ASC' },
    });
  }

  async replace(
    folderId: string,
    userIds: string[],
    actorId: string,
  ): Promise<void> {
    await this.repo.delete({ folder_id: folderId });

    if (userIds.length === 0) {
      return;
    }

    const members = userIds.map((userId) =>
      this.repo.create({
        folder_id: folderId,
        user_id: userId,
        added_by_id: actorId,
      }),
    );

    await this.repo.save(members);
  }

  async deleteByFolder(folderId: string): Promise<void> {
    await this.repo.delete({ folder_id: folderId });
  }
}
