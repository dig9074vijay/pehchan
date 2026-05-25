import { Column, CreateDateColumn, DeleteDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('user')
export class User {
  @PrimaryColumn({ type: 'uuid', default: () => 'gen_random_uuid()' })
  userId: string;

  @Index('IDX_user_UCC')
  @Column({ type: 'varchar', length: 10, nullable: true })
  UCC: string;

  @Index('IDX_user_mobileNumber')
  @Column({ type: 'varchar', length: 15, nullable: false })
  mobileNumber: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  name: string;

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 12, nullable: true, unique: true })
  pan: string;

  @Column({ type: 'jsonb', default: '{}', nullable: true })
  depository: object;

  @Column({ type: 'varchar', length: 16, nullable: true })
  ckycNo: string;

  @Column({ type: 'varchar', length: 10, array: true, default: '{}', nullable: true })
  products: string[];

  @Column({ type: 'varchar', length: 10, array: true, default: '{}', nullable: true, name: 'order_types' })
  orderTypes: string[];

  @Column({ type: 'varchar', length: 10, array: true, default: '{}', nullable: true })
  exchanges: string[];

  @Column({ type: 'varchar', length: 10, nullable: true })
  broker: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userType: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  image: string;

  @Column({ type: 'boolean', nullable: false, default: false })
  blocked: boolean;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
