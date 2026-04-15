import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('pincodes')
@Index(['city'])
@Index(['district'])
@Index(['state'])
export class Pincodes {
  @PrimaryColumn({ type: 'varchar', length: 6 })
  pincode: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  district: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  state: string;

  @Column({ type: 'varchar', length: 100, nullable: false, default: 'India' })
  country: string;

  @Column({ type: 'jsonb', nullable: false, default: () => "'[]'" })
  areas: string[];

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
