import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { LocalAuthMethod } from '../enum/AuthEnum';

export enum AuthChallengeStatus {
  PENDING = 'pending',
  USED = 'used',
  EXPIRED = 'expired',
  FAILED = 'failed',
}

@Entity('auth_challenges')
export class AuthChallenge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_auth_challenges_userId')
  @Column({ type: 'uuid', nullable: false })
  userId: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  deviceId: string;

  @Index('IDX_auth_challenges_publicKeyId')
  @Column({ type: 'uuid', nullable: false })
  publicKeyId: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  nonce: string;

  @Column({ type: 'varchar', length: 16, nullable: false, default: LocalAuthMethod.MPIN })
  authMethod: LocalAuthMethod;

  @Column({ type: 'varchar', length: 32, nullable: false, default: AuthChallengeStatus.PENDING })
  status: AuthChallengeStatus;

  @Column({ type: 'timestamptz', nullable: false })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  failureReason: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
