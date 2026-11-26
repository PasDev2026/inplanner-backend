import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { TransferRequestEntity } from './transfer-request.entity';
import { TransferFileKind } from '../domain/mobility.enums';

@Entity('transfer_request_files')
export class TransferRequestFileEntity {
  @PrimaryGeneratedColumn('uuid')
  id_file: string;

  @Column({ type: 'uuid' })
  request_id: string;

  @Column({ type: 'varchar', length: 30 })
  kind: TransferFileKind;

  @Column({ length: 255 })
  file_name: string;

  @Column({ length: 100 })
  mime_type: string;

  @Column({ type: 'int' })
  bytes: number;

  @Column({ type: 'text', unique: true })
  storage_key: string;

  @Column({ type: 'uuid' })
  uploaded_by_id: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => TransferRequestEntity, (request) => request.files)
  @JoinColumn({ name: 'request_id' })
  request: TransferRequestEntity;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'uploaded_by_id' })
  uploaded_by: UserEntity;
}
