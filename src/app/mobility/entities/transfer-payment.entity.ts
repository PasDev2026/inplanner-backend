import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { TransferRequestEntity } from './transfer-request.entity';
import { MobilityPaymentMethodEntity } from './mobility-payment-method.entity';
import { MobilityPaymentSourceEntity } from './mobility-payment-source.entity';
import { PaymentStatus } from '../domain/mobility.enums';

@Entity('transfer_payments')
export class TransferPaymentEntity {
  @PrimaryGeneratedColumn('uuid')
  id_payment: string;

  @Column({ type: 'uuid', unique: true })
  request_id: string;

  @Column({ type: 'varchar', length: 20, default: PaymentStatus.PENDIENTE })
  status: PaymentStatus;

  /** Código del catálogo mobility_payment_methods. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  method: string | null;

  /** Código del catálogo mobility_payment_sources. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  origin: string | null;

  @Column({ type: 'uuid', nullable: true })
  paid_by_id: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  paid_at: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  @OneToOne(() => TransferRequestEntity, (request) => request.payment)
  @JoinColumn({ name: 'request_id' })
  request: TransferRequestEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'paid_by_id' })
  paid_by: UserEntity | null;

  @ManyToOne(() => MobilityPaymentMethodEntity, { nullable: true })
  @JoinColumn({ name: 'method', referencedColumnName: 'codigo' })
  payment_method: MobilityPaymentMethodEntity | null;

  @ManyToOne(() => MobilityPaymentSourceEntity, { nullable: true })
  @JoinColumn({ name: 'origin', referencedColumnName: 'codigo' })
  payment_source: MobilityPaymentSourceEntity | null;
}
