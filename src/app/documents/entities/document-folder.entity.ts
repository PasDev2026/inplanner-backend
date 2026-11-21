import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PrivacyLevel } from '../../../common/enums/privacy-level.enum';
import { AreaEntity } from '../../areas/entities/area.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { DocumentFolderMemberEntity } from './document-folder-member.entity';

@Entity('document_folders')
export class DocumentFolderEntity {
  @PrimaryGeneratedColumn('uuid')
  id_folder: string;

  @Column({ length: 150 })
  name: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  parent_id: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  root_folder_id: string | null;

  @Index()
  @Column({ type: 'uuid' })
  owner_id: string;

  @Index()
  @Column({ type: 'smallint', default: PrivacyLevel.PUBLICO })
  privacy_level: PrivacyLevel;

  @Index()
  @Column({ type: 'int', nullable: true })
  area_id: number | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  sede_id: string | null;

  @Column({ type: 'uuid' })
  created_by_id: string;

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

  @ManyToOne(() => DocumentFolderEntity, (folder) => folder.children, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parent_id' })
  parent: DocumentFolderEntity | null;

  @OneToMany(() => DocumentFolderEntity, (folder) => folder.parent)
  children: DocumentFolderEntity[];

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'owner_id' })
  owner: UserEntity;

  @ManyToOne(() => AreaEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'area_id' })
  area: AreaEntity | null;

  @OneToMany(() => DocumentFolderMemberEntity, (member) => member.folder)
  members: DocumentFolderMemberEntity[];
}
