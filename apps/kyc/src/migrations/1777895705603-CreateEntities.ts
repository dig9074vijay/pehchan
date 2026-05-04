import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEntities1777895705603 implements MigrationInterface {
  name = 'CreateEntities1777895705603';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "pincodes" ("pincode" character varying(6) NOT NULL, "city" character varying(100) NOT NULL, "district" character varying(100) NOT NULL, "state" character varying(100) NOT NULL, "country" character varying(100) NOT NULL DEFAULT 'India', "areas" jsonb NOT NULL DEFAULT '[]', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_aac93bcfe7827ed3364ee54101e" PRIMARY KEY ("pincode"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_009ca13b98463c5a5986fccaa1" ON "pincodes" ("state") `);
    await queryRunner.query(`CREATE INDEX "IDX_ea5a7de1c9ac666e92e349744c" ON "pincodes" ("district") `);
    await queryRunner.query(`CREATE INDEX "IDX_224ac4d1b31cedfb513785e386" ON "pincodes" ("city") `);
    await queryRunner.query(
      `CREATE TABLE "employees" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "mobile" character varying(15) NOT NULL, "email" character varying(255) NOT NULL, "roles" jsonb NOT NULL DEFAULT '[]', "designation" character varying(100) NOT NULL, "active" boolean NOT NULL DEFAULT true, "signature" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_a71bb5a4ec335c7592d1e7fc107" UNIQUE ("mobile"), CONSTRAINT "UQ_765bc1ac8967533a04c74a9f6af" UNIQUE ("email"), CONSTRAINT "PK_b9535a98350d5b26e7eb0c26af4" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_54f2d9091241b09e4840b52be7" ON "employees" ("active") `);
    await queryRunner.query(`CREATE INDEX "IDX_765bc1ac8967533a04c74a9f6a" ON "employees" ("email") `);
    await queryRunner.query(`CREATE INDEX "IDX_a71bb5a4ec335c7592d1e7fc10" ON "employees" ("mobile") `);
    await queryRunner.query(
      `CREATE TABLE "banks" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "code" character varying(50) NOT NULL, "branches" integer NOT NULL DEFAULT '0', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_337dd3f2308d7c154612e14196a" UNIQUE ("code"), CONSTRAINT "PK_3975b5f684ec241e3901db62d77" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_bc680de8ba9d7878fddcecd610" ON "banks" ("name") `);
    await queryRunner.query(`CREATE INDEX "IDX_337dd3f2308d7c154612e14196" ON "banks" ("code") `);
    await queryRunner.query(
      `CREATE TABLE "branches" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "bank_id" uuid NOT NULL, "branch" character varying(255) NOT NULL, "ifsc" character varying(11) NOT NULL, "address" text NOT NULL, "micr" character varying(9), "city" character varying(100) NOT NULL, "state" character varying(100) NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_1df99f6922bcdfd6acc97a53c5c" UNIQUE ("ifsc"), CONSTRAINT "PK_7f37d3b42defea97f1df0d19535" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_84029576a08e8693a023cd6d13" ON "branches" ("state") `);
    await queryRunner.query(`CREATE INDEX "IDX_9f32b7d790e4a3f956759ecf1d" ON "branches" ("city") `);
    await queryRunner.query(`CREATE INDEX "IDX_38fb429f211cf6d6d747616139" ON "branches" ("bank_id") `);
    await queryRunner.query(`CREATE INDEX "IDX_1df99f6922bcdfd6acc97a53c5" ON "branches" ("ifsc") `);
    await queryRunner.query(
      `CREATE TABLE "applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid, "phone" character varying(15) NOT NULL, "email" character varying(255), "pan" character varying(10), "name" character varying(255), "full_name" character varying(255), "date_of_birth" date, "father_name" character varying(255), "mother_name" character varying(255), "spouse_name" character varying(255), "gender" character varying(50), "marital_status" character varying(50), "occupation" character varying(100), "current_step" character varying(100), "next_step" character varying(100), "income_segment" character varying(50), "trading_experience" character varying(50), "segments" jsonb DEFAULT '[]', "politically_exposed" boolean NOT NULL DEFAULT false, "non_residential_indian" boolean NOT NULL DEFAULT false, "nationality" character varying(100), "contract_note_preference" character varying(50), "regulatory_actions" text, "settlement_time_frame" character varying(50), "accounts" jsonb DEFAULT '[]', "current_aadhaar_address" jsonb, "permanent_aadhaar_address" jsonb, "location" jsonb, "cvl_kra_data" jsonb, "ckyc_data" jsonb, "category" character varying(50), "kra_fetch_status" character varying(50), "kra_update_status" character varying(50), "kra_esign_required" boolean NOT NULL DEFAULT false, "is_pan_verified" boolean NOT NULL DEFAULT false, "is_email_verified" boolean NOT NULL DEFAULT false, "is_bank_account_verified" boolean NOT NULL DEFAULT false, "is_income_proof_verified" boolean NOT NULL DEFAULT false, "is_application_completed" boolean NOT NULL DEFAULT false, "pan_verification_mode" character varying(20), "income_proof_document_type" character varying(50), "account_verification_mode" character varying(20), "rejected_steps" jsonb DEFAULT '{}', "modified_steps" jsonb DEFAULT '{}', "comments" text, "assigned_to" uuid, "referred_by" character varying(255), "e_sign_details" jsonb, "e_sign_attempt" integer NOT NULL DEFAULT '0', "bank_account_number" character varying(50), "bank_ifsc_code" character varying(11), "bank_branch" character varying(255), "bank_verification_attempts" integer NOT NULL DEFAULT '0', "rpd_id" character varying(255), "rpd_status" character varying(50), "rpd_upi_link" character varying(500), "rpd_created_at" TIMESTAMP, "rpd_approved_at" TIMESTAMP, "location_captured_at" TIMESTAMP, "ip_address" character varying(50), "display_name" character varying(255), "aadhaar_number" character varying(4), "signature_uploaded" boolean NOT NULL DEFAULT false, "signature" text, "face_match_score" numeric(5,2), "bank_name_match_score" numeric(5,2), "account_aggregator_consent_id" character varying(255), "account_aggregator_fetch_id" character varying(255), "account_aggregator_fetch_status" character varying(50), "account_aggregator_failure_reason" text, "account_aggregator_metadata" jsonb, "e_signature_id" character varying(255), "e_signature_completed" boolean NOT NULL DEFAULT false, "kra_signature_id" character varying(255), "dp_id" character varying(50), "e_stamp_id" character varying(100), "nominees" jsonb DEFAULT '[]', "workflow_data" jsonb DEFAULT '{}', "ucc" character varying(50), "exchange" character varying(50), "status" character varying(50), "rejection_reason" text, "rejection_comments" text, "closure_date" TIMESTAMP, "closure_reason" text, "income" character varying(50), "kra_data" jsonb, "e_sign_attempts" integer NOT NULL DEFAULT '0', "income_proof_rekyc_date" TIMESTAMP, "income_proof_rekyc_document" character varying(500), "income_no_change_consent" boolean NOT NULL DEFAULT false, "verified_at" TIMESTAMP, "e_signed_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_938c0a27255637bde919591888f" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_ccc5baa2284fb63c9fa92b88d7" ON "applications" ("account_aggregator_consent_id") `);
    await queryRunner.query(`CREATE INDEX "IDX_b6840ec71b49d33de0afbe7ca5" ON "applications" ("account_aggregator_fetch_id") `);
    await queryRunner.query(`CREATE INDEX "IDX_cc70cc7ebe215c3eaf21adab03" ON "applications" ("is_application_completed") `);
    await queryRunner.query(`CREATE INDEX "IDX_bbf7996038ec92e75f962b0769" ON "applications" ("current_step") `);
    await queryRunner.query(`CREATE INDEX "IDX_2baf0260f6259f4642b3e46d5d" ON "applications" ("pan") `);
    await queryRunner.query(`CREATE INDEX "IDX_ac02d723199b0ebf2d838a9fc4" ON "applications" ("email") `);
    await queryRunner.query(`CREATE INDEX "IDX_cfdc77c7fe9881061c1b5454e4" ON "applications" ("phone") `);
    await queryRunner.query(`CREATE INDEX "IDX_9e7594d5b474d9cbebba15c1ae" ON "applications" ("user_id") `);
    await queryRunner.query(
      `ALTER TABLE "branches" ADD CONSTRAINT "FK_38fb429f211cf6d6d7476161397" FOREIGN KEY ("bank_id") REFERENCES "banks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "branches" DROP CONSTRAINT "FK_38fb429f211cf6d6d7476161397"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9e7594d5b474d9cbebba15c1ae"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_cfdc77c7fe9881061c1b5454e4"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ac02d723199b0ebf2d838a9fc4"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2baf0260f6259f4642b3e46d5d"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bbf7996038ec92e75f962b0769"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_cc70cc7ebe215c3eaf21adab03"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_b6840ec71b49d33de0afbe7ca5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ccc5baa2284fb63c9fa92b88d7"`);
    await queryRunner.query(`DROP TABLE "applications"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1df99f6922bcdfd6acc97a53c5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_38fb429f211cf6d6d747616139"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9f32b7d790e4a3f956759ecf1d"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_84029576a08e8693a023cd6d13"`);
    await queryRunner.query(`DROP TABLE "branches"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_337dd3f2308d7c154612e14196"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bc680de8ba9d7878fddcecd610"`);
    await queryRunner.query(`DROP TABLE "banks"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a71bb5a4ec335c7592d1e7fc10"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_765bc1ac8967533a04c74a9f6a"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_54f2d9091241b09e4840b52be7"`);
    await queryRunner.query(`DROP TABLE "employees"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_224ac4d1b31cedfb513785e386"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ea5a7de1c9ac666e92e349744c"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_009ca13b98463c5a5986fccaa1"`);
    await queryRunner.query(`DROP TABLE "pincodes"`);
  }
}
