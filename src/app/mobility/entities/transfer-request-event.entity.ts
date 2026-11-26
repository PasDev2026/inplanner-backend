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
import { TransferEventType } from '../domain/mobility.enums';

@Entity('transfer_request_events')
export class TransferRequestEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id_event: string;

  @Column({ type: 'uuid' })
  request_id: string;

  @Column({ type: 'varchar', length: 30 })
  event_type: TransferEventType;

  @Column({ type: 'varchar', length: 30, nullable: true })
  from_status: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  to_status: string | null;

  @Column({ type: 'uuid' })
  actor_id: string;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => TransferRequestEntity, (request) => request.events)
  @JoinColumn({ name: 'request_id' })
  request: TransferRequestEntity;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'actor_id' })
  actor: UserEntity;
}
