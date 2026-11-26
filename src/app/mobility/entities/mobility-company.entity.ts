import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('mobility_companies')
export class MobilityCompanyEntity {
  @PrimaryGeneratedColumn('uuid')
  id_company: string;

  @Column({ length: 150 })
  nombre: string;

  @Column({ type: 'varchar', length: 11, nullable: true })
  ruc: string | null;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
