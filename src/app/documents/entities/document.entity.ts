import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DocumentFolderEntity } from './document-folder.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('documents')
export class DocumentEntity {
  @PrimaryGeneratedColumn('uuid')
  id_document: string;

  @Index()
  @Column({ type: 'uuid' })
  folder_id: string;

  @Column({ length: 255 })
  file_name: string;

  @Column({ type: 'text', unique: true })
  storage_key: string;

  @Column({ length: 150 })
  mime_type: string;

  @Column({ length: 16 })
  extension: string;

  @Column({ type: 'int' })
  bytes: number;

  @Index()
  @Column({ type: 'uuid' })
  uploaded_by_id: string;

  @Column({ type: 'uuid', nullable: true })
  updated_by_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  deleted_by_id: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  deleted_by_name: string | null;

  @Column({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  deleted_batch_id: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => DocumentFolderEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'folder_id' })
  folder: DocumentFolderEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'uploaded_by_id' })
  uploadedBy: UserEntity;
}
