import { MigrationInterface, QueryRunner } from 'typeorm';

export class ApplicationTableUpdate1776071904436 implements MigrationInterface {
  name = 'ApplicationTableUpdate1776071904436';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "applications" ADD "ckyc_data" jsonb`);
    await queryRunner.query(`ALTER TABLE "applications" ADD "category" character varying(50)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "category"`);
    await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "ckyc_data"`);
  }
}
