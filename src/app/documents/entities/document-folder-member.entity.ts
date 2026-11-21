import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DocumentFolderEntity } from './document-folder.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('document_folder_members')
@Index('uq_document_folder_members', ['folder_id', 'user_id'], {
  unique: true,
})
export class DocumentFolderMemberEntity {
  @PrimaryGeneratedColumn('uuid')
  id_member: string;

  @Column({ type: 'uuid' })
  folder_id: string;

  @Index()
  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'uuid', nullable: true })
  added_by_id: string | null;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => DocumentFolderEntity, (folder) => folder.members, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'folder_id' })
  folder: DocumentFolderEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;
}
