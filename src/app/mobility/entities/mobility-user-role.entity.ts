import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { MobilityRole } from '../domain/mobility.enums';

@Entity('mobility_user_roles')
@Unique('uq_mobility_user_roles', ['user_id', 'rol'])
export class MobilityUserRoleEntity {
  @PrimaryGeneratedColumn('uuid')
  id_user_role: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'varchar', length: 20 })
  rol: MobilityRole;

  @Column({ type: 'uuid', nullable: true })
  assigned_by_id: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_by_id' })
  assigned_by: UserEntity;
}
