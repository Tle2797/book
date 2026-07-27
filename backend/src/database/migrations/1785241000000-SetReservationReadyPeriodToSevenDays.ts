import { MigrationInterface, QueryRunner } from 'typeorm';

export class SetReservationReadyPeriodToSevenDays1785241000000 implements MigrationInterface {
  name = 'SetReservationReadyPeriodToSevenDays1785241000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "reservations"
      SET "expires_at" = "ready_at" + INTERVAL '7 days'
      WHERE "status" = 'READY' AND "ready_at" IS NOT NULL
    `);
  }

  async down(): Promise<void> {
    // The previous expiration dates cannot be reconstructed safely.
  }
}
