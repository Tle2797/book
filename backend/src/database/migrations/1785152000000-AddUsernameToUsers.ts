import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsernameToUsers1785152000000 implements MigrationInterface {
  name = 'AddUsernameToUsers1785152000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "username" character varying(30)`,
    );
    await queryRunner.query(`
      UPDATE "users"
      SET "username" = CASE
        WHEN "email" = 'admin@example.com' THEN 'admin'
        WHEN "email" = 'user@example.com' THEN 'user'
        ELSE 'member_' || "id"::text
      END
    `);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_username_unique" ON "users" ("username")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_users_username_unique"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "username"`);
  }
}
