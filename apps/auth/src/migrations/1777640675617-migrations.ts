import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migrations1777640675617 implements MigrationInterface {
  name = 'Migrations1777640675617';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user_sessions" ("id" character varying(26) NOT NULL, "userId" uuid NOT NULL, "sessionTokenHash" character varying(128) NOT NULL, "refreshTokenHash" character varying(128) NOT NULL, "currentRefreshId" character varying(64) NOT NULL, "status" character varying(32) NOT NULL DEFAULT 'active', "deviceId" character varying(128) NOT NULL, "deviceType" character varying(16) NOT NULL, "deviceModel" character varying(128) NOT NULL, "osVersion" character varying(32) NOT NULL, "appVersion" character varying(32) NOT NULL, "deviceFingerprintHash" character varying(128) NOT NULL, "ipAddress" character varying(64), "userAgent" text, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "refreshExpiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "lastActivityAt" TIMESTAMP WITH TIME ZONE, "lastRefreshedAt" TIMESTAMP WITH TIME ZONE, "revokedAt" TIMESTAMP WITH TIME ZONE, "revokeReason" character varying(128), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e93e031a5fed190d4789b6bfd83" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_user_sessions_userId" ON "user_sessions" ("userId") `);
    await queryRunner.query(
      `CREATE TABLE "user_devices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "deviceId" character varying(128) NOT NULL, "deviceType" character varying(16) NOT NULL, "keyAlgorithm" character varying(32) NOT NULL, "publicKeyPem" text NOT NULL, "deviceFingerprintHash" character varying(128) NOT NULL, "status" character varying(32) NOT NULL DEFAULT 'active', "failedAttempts" integer NOT NULL DEFAULT '0', "lockedUntil" TIMESTAMP WITH TIME ZONE, "lastUsedAt" TIMESTAMP WITH TIME ZONE, "biometricEnabled" boolean NOT NULL DEFAULT false, "biometricEnabledAt" TIMESTAMP WITH TIME ZONE, "revokedAt" TIMESTAMP WITH TIME ZONE, "revokeReason" character varying(128), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c9e7e648903a9e537347aba4371" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_user_devices_userId" ON "user_devices" ("userId") `);
    await queryRunner.query(`CREATE INDEX "IDX_user_devices_deviceId" ON "user_devices" ("deviceId") `);
    await queryRunner.query(`CREATE INDEX "IDX_user_devices_user_device" ON "user_devices" ("userId", "deviceId") `);
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "deviceId" character varying(128) NOT NULL, "publicKeyId" uuid NOT NULL, "nonce" character varying(128) NOT NULL, "authMethod" character varying(16) NOT NULL DEFAULT 'mpin', "status" character varying(32) NOT NULL DEFAULT 'pending', "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "usedAt" TIMESTAMP WITH TIME ZONE, "failureReason" character varying(128), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6993bc9c45bbf5948e4118de560" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_auth_challenges_userId" ON "auth_challenges" ("userId") `);
    await queryRunner.query(`CREATE INDEX "IDX_auth_challenges_publicKeyId" ON "auth_challenges" ("publicKeyId") `);
    await queryRunner.query(
      `CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid, "event" character varying(64) NOT NULL, "status" character varying(16) NOT NULL, "deviceId" character varying(128), "publicKeyId" uuid, "ipAddress" character varying(64), "userAgent" text, "metadata" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_userId" ON "audit_logs" ("userId") `);
    await queryRunner.query(`ALTER TABLE "user" ADD "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
    await queryRunner.query(`ALTER TABLE "user" ADD "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
    await queryRunner.query(`ALTER TABLE "user" ALTER COLUMN "userId" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "user" ALTER COLUMN "userId" SET DEFAULT uuid_generate_v4()`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" ALTER COLUMN "userId" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "user" ALTER COLUMN "userId" SET DEFAULT uuid_generate_v4()`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "updatedAt"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "createdAt"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_audit_logs_userId"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_auth_challenges_publicKeyId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_auth_challenges_userId"`);
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_user_devices_user_device"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_user_devices_deviceId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_user_devices_userId"`);
    await queryRunner.query(`DROP TABLE "user_devices"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_user_sessions_userId"`);
    await queryRunner.query(`DROP TABLE "user_sessions"`);
  }
}
