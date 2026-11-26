import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { MobilityCompanyEntity } from './mobility-company.entity';
import { MobilityLocationEntity } from './mobility-location.entity';
import { TransferRequestFileEntity } from './transfer-request-file.entity';
import { TransferRequestEventEntity } from './transfer-request-event.entity';
import { TransferPaymentEntity } from './transfer-payment.entity';
import { TransferStatus } from '../domain/mobility.enums';
import { numericTransformer } from './numeric.transformer';

@Entity('transfer_requests')
@Index('idx_transfer_requests_requester', ['requester_id', 'created_at'])
@Index('idx_transfer_requests_supervisor', [
  'supervisor_id',
  'status',
  'created_at',
])
@Index('idx_transfer_requests_company', ['company_id', 'created_at'])
@Index('idx_transfer_requests_status', ['status', 'created_at'])
@Index('idx_transfer_requests_travel_date', ['travel_date'])
@Index('idx_transfer_requests_created_at', ['created_at'])
export class TransferRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id_request: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  requester_id: string;

  @Column({ type: 'uuid', nullable: true })
  supervisor_id: string | null;

  @Column({ type: 'date' })
  travel_date: string;

  @Column({ type: 'uuid', nullable: true })
  origin_location_id: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  origin_other: string | null;

  @Column({ type: 'uuid', nullable: true })
  destination_location_id: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  destination_other: string | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: numericTransformer,
  })
  estimated_amount: number;

  @Column({ length: 3, default: 'PEN' })
  currency: string;

  @Column({
    type: 'varchar',
    length: 30,
    default: TransferStatus.PENDIENTE_JEFATURA,
  })
  status: TransferStatus;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: numericTransformer,
  })
  final_amount: number | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  closed_at: Date | null;

  @ManyToOne(() => MobilityCompanyEntity)
  @JoinColumn({ name: 'company_id' })
  company: MobilityCompanyEntity;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'requester_id' })
  requester: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: UserEntity | null;

  @ManyToOne(() => MobilityLocationEntity, { nullable: true })
  @JoinColumn({ name: 'origin_location_id' })
  origin_location: MobilityLocationEntity | null;

  @ManyToOne(() => MobilityLocationEntity, { nullable: true })
  @JoinColumn({ name: 'destination_location_id' })
  destination_location: MobilityLocationEntity | null;

  @OneToMany(() => TransferRequestFileEntity, (file) => file.request)
  files: TransferRequestFileEntity[];

  @OneToMany(() => TransferRequestEventEntity, (event) => event.request)
  events: TransferRequestEventEntity[];

  @OneToOne(() => TransferPaymentEntity, (payment) => payment.request)
  payment: TransferPaymentEntity | null;
}
