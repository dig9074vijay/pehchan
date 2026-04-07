import { MigrationInterface, QueryRunner } from 'typeorm';

export class ApplicationTable1775546636495 implements MigrationInterface {
  name = 'ApplicationTable1775546636495';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid, "phone" character varying(15) NOT NULL, "email" character varying(255), "pan" character varying(10), "name" character varying(255), "date_of_birth" date, "father_name" character varying(255), "mother_name" character varying(255), "spouse_name" character varying(255), "gender" character varying(50), "marital_status" character varying(50), "occupation" character varying(100), "current_step" character varying(100), "next_step" character varying(100), "income_segment" character varying(50), "trading_experience" character varying(50), "segments" jsonb DEFAULT '[]', "politically_exposed" boolean NOT NULL DEFAULT false, "non_residential_indian" boolean NOT NULL DEFAULT false, "nationality" character varying(100), "contract_note_preference" character varying(50), "regulatory_actions" text, "settlement_time_frame" character varying(50), "accounts" jsonb DEFAULT '[]', "current_aadhaar_address" jsonb, "permanent_aadhaar_address" jsonb, "location" jsonb, "cvl_kra_data" jsonb, "kra_fetch_status" character varying(50), "kra_update_status" character varying(50), "kra_esign_required" boolean NOT NULL DEFAULT false, "is_pan_verified" boolean NOT NULL DEFAULT false, "is_email_verified" boolean NOT NULL DEFAULT false, "is_bank_account_verified" boolean NOT NULL DEFAULT false, "is_income_proof_verified" boolean NOT NULL DEFAULT false, "is_application_completed" boolean NOT NULL DEFAULT false, "pan_verification_mode" character varying(20), "income_proof_document_type" character varying(50), "account_verification_mode" character varying(20), "rejected_steps" jsonb DEFAULT '{}', "modified_steps" jsonb DEFAULT '{}', "comments" text, "assigned_to" uuid, "referred_by" character varying(255), "e_sign_details" jsonb, "e_sign_attempt" integer NOT NULL DEFAULT '0', "bank_verification_attempts" integer NOT NULL DEFAULT '0', "rpd_id" character varying(255), "rpd_status" character varying(50), "rpd_upi_link" character varying(500), "rpd_created_at" TIMESTAMP, "location_captured_at" TIMESTAMP, "verified_at" TIMESTAMP, "e_signed_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_938c0a27255637bde919591888f" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_cc70cc7ebe215c3eaf21adab03" ON "applications" ("is_application_completed") `);
    await queryRunner.query(`CREATE INDEX "IDX_bbf7996038ec92e75f962b0769" ON "applications" ("current_step") `);
    await queryRunner.query(`CREATE INDEX "IDX_2baf0260f6259f4642b3e46d5d" ON "applications" ("pan") `);
    await queryRunner.query(`CREATE INDEX "IDX_ac02d723199b0ebf2d838a9fc4" ON "applications" ("email") `);
    await queryRunner.query(`CREATE INDEX "IDX_cfdc77c7fe9881061c1b5454e4" ON "applications" ("phone") `);
    await queryRunner.query(`CREATE INDEX "IDX_9e7594d5b474d9cbebba15c1ae" ON "applications" ("user_id") `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_9e7594d5b474d9cbebba15c1ae"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_cfdc77c7fe9881061c1b5454e4"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ac02d723199b0ebf2d838a9fc4"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2baf0260f6259f4642b3e46d5d"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bbf7996038ec92e75f962b0769"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_cc70cc7ebe215c3eaf21adab03"`);
    await queryRunner.query(`DROP TABLE "applications"`);
  }
}
