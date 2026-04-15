import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, Index, ManyToOne, JoinColumn } from 'typeorm';
import { Banks } from './Banks';

@Entity('branches')
@Index(['ifsc'])
@Index(['bankId'])
@Index(['city'])
@Index(['state'])
export class Branches {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'bank_id', type: 'uuid', nullable: false })
  bankId: string;

  @ManyToOne(() => Banks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bank_id' })
  bank: Banks;

  @Column({ type: 'varchar', length: 255, nullable: false })
  branch: string;

  @Column({ type: 'varchar', length: 11, nullable: false, unique: true })
  ifsc: string;

  @Column({ type: 'text', nullable: false })
  address: string;

  @Column({ type: 'varchar', length: 9, nullable: true })
  micr: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  state: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
