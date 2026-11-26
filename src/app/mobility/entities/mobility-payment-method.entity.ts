import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PaymentOriginMode } from '../domain/mobility.enums';

@Entity('mobility_payment_methods')
export class MobilityPaymentMethodEntity {
  @PrimaryGeneratedColumn('uuid')
  id_method: string;

  @Column({ length: 30 })
  codigo: string;

  @Column({ length: 100 })
  nombre: string;

  @Column({
    type: 'varchar',
    length: 15,
    default: PaymentOriginMode.NO,
  })
  origen_modo: PaymentOriginMode;

  @Column({ default: true })
  requiere_sustento: boolean;

  @Column({ default: true })
  activo: boolean;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
