import { MigrationInterface, QueryRunner } from 'typeorm';

export class LinkReservationToBorrow1785153000000 implements MigrationInterface {
  name = 'LinkReservationToBorrow1785153000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" ADD "reservation_id" integer`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_borrow_transactions_reservation_id" ON "borrow_transactions" ("reservation_id") WHERE "reservation_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" ADD CONSTRAINT "FK_borrow_transactions_reservation_id" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" DROP CONSTRAINT "FK_borrow_transactions_reservation_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_borrow_transactions_reservation_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" DROP COLUMN "reservation_id"`,
    );
  }
}
