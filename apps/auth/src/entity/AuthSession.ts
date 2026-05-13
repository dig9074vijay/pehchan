import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export enum SessionStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
}

@Entity('user_sessions')
export class AuthSession {
  @PrimaryColumn({ type: 'varchar', length: 26 })
  id: string;

  @Index('IDX_user_sessions_userId')
  @Column({ type: 'uuid', nullable: false })
  userId: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  sessionTokenHash: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  refreshTokenHash: string;

  @Column({ type: 'varchar', length: 64, nullable: false })
  currentRefreshId: string;

  @Column({ type: 'varchar', length: 32, nullable: false, default: SessionStatus.ACTIVE })
  status: SessionStatus;

  @Column({ type: 'varchar', length: 128, nullable: false })
  deviceId: string;

  @Column({ type: 'varchar', length: 16, nullable: false })
  deviceType: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  deviceModel: string;

  @Column({ type: 'varchar', length: 32, nullable: false })
  osVersion: string;

  @Column({ type: 'varchar', length: 32, nullable: false })
  appVersion: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  deviceFingerprintHash: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ipAddress: string | null;

  @Column({ type: 'text', nullable: true })
  userAgent: string | null;

  @Column({ type: 'timestamptz', nullable: false })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: false })
  refreshExpiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastActivityAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastRefreshedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  revokeReason: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
