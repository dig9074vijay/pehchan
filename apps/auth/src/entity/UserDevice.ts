import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { MobileDeviceType } from '../interfaces/AuthModel';
import { DeviceKeyAlgorithm, UserDeviceStatus } from '../enum/AuthEnum';

@Entity('user_devices')
@Index('IDX_user_devices_user_device', ['userId', 'deviceId'])
export class UserDevice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_user_devices_userId')
  @Column({ type: 'uuid', nullable: false })
  userId: string;

  @Index('IDX_user_devices_deviceId')
  @Column({ type: 'varchar', length: 128, nullable: false })
  deviceId: string;

  @Column({ type: 'varchar', length: 16, nullable: false })
  deviceType: MobileDeviceType;

  @Column({ type: 'varchar', length: 32, nullable: false })
  keyAlgorithm: DeviceKeyAlgorithm;

  @Column({ type: 'text', nullable: false })
  publicKeyPem: string;

  @Column({ type: 'varchar', length: 128, nullable: false })
  deviceFingerprintHash: string;

  @Column({ type: 'varchar', length: 32, nullable: false, default: UserDeviceStatus.ACTIVE })
  status: UserDeviceStatus;

  @Column({ type: 'integer', nullable: false, default: 0 })
  failedAttempts: number;

  @Column({ type: 'timestamptz', nullable: true })
  lockedUntil: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @Column({ type: 'boolean', nullable: false, default: false })
  biometricEnabled: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  biometricEnabledAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  revokeReason: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
