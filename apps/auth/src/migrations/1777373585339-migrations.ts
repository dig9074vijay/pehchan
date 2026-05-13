import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migrations1777373585339 implements MigrationInterface {
  name = 'Migrations1777373585339';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user" ("id" SERIAL NOT NULL, "userId" uuid NOT NULL DEFAULT uuid_generate_v4(), "mobileNumber" character varying(15) NOT NULL, "email" character varying(50), "blocked" boolean NOT NULL, "resetPassword" boolean NOT NULL, CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_user_userId" ON "user" ("userId") `);
    await queryRunner.query(`CREATE INDEX "IDX_user_mobileNumber" ON "user" ("mobileNumber") `);
    await queryRunner.query(
      `CREATE TABLE "auth_sessions" ("id" character varying(26) NOT NULL, "userId" uuid NOT NULL, "sessionTokenHash" character varying(128) NOT NULL, "refreshTokenHash" character varying(128) NOT NULL, "currentRefreshId" character varying(64) NOT NULL, "status" character varying(32) NOT NULL DEFAULT 'active', "deviceId" character varying(128) NOT NULL, "deviceType" character varying(16) NOT NULL, "deviceModel" character varying(128) NOT NULL, "osVersion" character varying(32) NOT NULL, "appVersion" character varying(32) NOT NULL, "deviceFingerprintHash" character varying(128) NOT NULL, "ipAddress" character varying(64), "userAgent" text, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "refreshExpiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "lastActivityAt" TIMESTAMP WITH TIME ZONE, "lastRefreshedAt" TIMESTAMP WITH TIME ZONE, "revokedAt" TIMESTAMP WITH TIME ZONE, "revokeReason" character varying(128), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_641507381f32580e8479efc36cd" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_auth_sessions_userId" ON "auth_sessions" ("userId") `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_auth_sessions_userId"`);
    await queryRunner.query(`DROP TABLE "auth_sessions"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_user_mobileNumber"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_user_userId"`);
    await queryRunner.query(`DROP TABLE "user"`);
  }
}
