import { MigrationInterface, QueryRunner } from 'typeorm';

export class SetBorrowPeriodToSevenDays1785240000000 implements MigrationInterface {
  name = 'SetBorrowPeriodToSevenDays1785240000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "borrow_transactions"
      SET "due_date" = "borrow_date" + INTERVAL '7 days'
      WHERE "borrow_date" IS NOT NULL
    `);
  }

  async down(): Promise<void> {
    // The previous due dates cannot be reconstructed safely.
  }
}
