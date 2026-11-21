import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';

export type DocumentPermissionLevel = 'VIEWER' | 'EDITOR' | 'NONE';

@Entity('document_permissions')
export class DocumentPermissionEntity {
  @PrimaryGeneratedColumn('uuid')
  id_permission: string;

  @Column({ type: 'uuid', unique: true })
  user_id: string;

  @Column({ type: 'varchar', length: 10 })
  permission: DocumentPermissionLevel;

  @Column({ type: 'uuid', nullable: true })
  granted_by_id: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'granted_by_id' })
  granted_by: UserEntity | null;
}
