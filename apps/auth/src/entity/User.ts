import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Index('IDX_user_userId')
  @Column({
    type: 'uuid',
    default: () => 'uuid_generate_v4()',
  })
  userId: string;

  @Index('IDX_user_mobileNumber')
  @Column({ type: 'varchar', length: 15, nullable: false })
  mobileNumber: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  email: string;

  @Column({ type: 'boolean', nullable: false })
  blocked: boolean;

  @Column({ type: 'boolean', nullable: false })
  resetPassword: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
