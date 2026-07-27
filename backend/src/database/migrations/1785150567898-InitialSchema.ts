import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1785150567898 implements MigrationInterface {
  name = 'InitialSchema1785150567898';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."notifications_type_enum" AS ENUM('BORROW_APPROVED', 'BORROW_REJECTED', 'BORROW_DUE_SOON', 'BORROW_OVERDUE', 'RESERVATION_READY', 'PASSWORD_CHANGED', 'PROFILE_UPDATED', 'GENERAL')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "title" character varying(200) NOT NULL, "message" text NOT NULL, "type" "public"."notifications_type_enum" NOT NULL, "is_read" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0f57a0c3adbbfd460935b7b046" ON "notifications"  ("user_id", "is_read", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."reservations_status_enum" AS ENUM('WAITING', 'READY', 'COMPLETED', 'CANCELLED', 'EXPIRED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "reservations" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "book_id" integer NOT NULL, "status" "public"."reservations_status_enum" NOT NULL DEFAULT 'WAITING', "reserved_at" TIMESTAMP WITH TIME ZONE NOT NULL, "ready_at" TIMESTAMP WITH TIME ZONE, "expires_at" TIMESTAMP WITH TIME ZONE, "cancelled_reason" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_da95cef71b617ac35dc5bcda243" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5f0e31891d9951bf92fbcb6733" ON "reservations"  ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7a6566dcc10c90181166f653fe" ON "reservations"  ("book_id", "status", "reserved_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('USER', 'ADMIN')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "name" character varying(120) NOT NULL, "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "phone" character varying(30), "profile_image" character varying(500), "role" "public"."users_role_enum" NOT NULL DEFAULT 'USER', "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users"  ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."borrow_transactions_status_enum" AS ENUM('PENDING', 'BORROWED', 'RETURNED', 'REJECTED', 'OVERDUE')`,
    );
    await queryRunner.query(
      `CREATE TABLE "borrow_transactions" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "book_id" integer NOT NULL, "admin_id" integer, "requested_at" TIMESTAMP WITH TIME ZONE NOT NULL, "borrow_date" TIMESTAMP WITH TIME ZONE, "due_date" TIMESTAMP WITH TIME ZONE, "return_date" TIMESTAMP WITH TIME ZONE, "status" "public"."borrow_transactions_status_enum" NOT NULL DEFAULT 'PENDING', "remark" text, "is_damaged" boolean NOT NULL DEFAULT false, "is_lost" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_07c3e586d245afce2602fac575d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_741fd74eb8ae5649d29c3300fc" ON "borrow_transactions"  ("due_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ad02cc397f54be1386f17e43dc" ON "borrow_transactions"  ("book_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b5c7ea5019fe06321f73c3b5b2" ON "borrow_transactions"  ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "description" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8b0be371d28245da6e4f4b6187" ON "categories"  ("name") `,
    );
    await queryRunner.query(
      `CREATE TABLE "books" ("id" SERIAL NOT NULL, "title" character varying(255) NOT NULL, "author" character varying(180) NOT NULL, "isbn" character varying(20) NOT NULL, "publisher" character varying(180), "description" text, "cover_image" character varying(500), "total_quantity" integer NOT NULL DEFAULT '0', "available_quantity" integer NOT NULL DEFAULT '0', "borrow_count" integer NOT NULL DEFAULT '0', "category_id" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_a744879b8ce4589b8e793d9292" CHECK ("borrow_count" >= 0), CONSTRAINT "CHK_6dd6ab52ab216bc28b7c00d1a2" CHECK ("available_quantity" <= "total_quantity"), CONSTRAINT "CHK_133594d9feb97e45bdef6b858e" CHECK ("available_quantity" >= 0), CONSTRAINT "CHK_29311813b35fcf857bb3486f86" CHECK ("total_quantity" >= 0), CONSTRAINT "PK_f3f2f25a099d24e12545b70b022" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3cd818eaf734a9d8814843f119" ON "books"  ("title") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4675aad2c57a7a793d26afbae9" ON "books"  ("author") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_54337dc30d9bb2c3fadebc6909" ON "books"  ("isbn") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_46f5b35b90175a660f99810bc9" ON "books"  ("category_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD CONSTRAINT "FK_4af5055a871c46d011345a255a6" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD CONSTRAINT "FK_ba6032a12f831ebf8cc3bc69c45" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" ADD CONSTRAINT "FK_c3148e6b318ea3e5900278736c2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" ADD CONSTRAINT "FK_b9ef77cfd5fa297b6d34d26fc9f" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" ADD CONSTRAINT "FK_98eb5ae11c8e846d03d14f299c0" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "books" ADD CONSTRAINT "FK_46f5b35b90175a660f99810bc97" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "books" DROP CONSTRAINT "FK_46f5b35b90175a660f99810bc97"`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" DROP CONSTRAINT "FK_98eb5ae11c8e846d03d14f299c0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" DROP CONSTRAINT "FK_b9ef77cfd5fa297b6d34d26fc9f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "borrow_transactions" DROP CONSTRAINT "FK_c3148e6b318ea3e5900278736c2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP CONSTRAINT "FK_ba6032a12f831ebf8cc3bc69c45"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP CONSTRAINT "FK_4af5055a871c46d011345a255a6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP CONSTRAINT "FK_9a8a82462cab47c73d25f49261f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_46f5b35b90175a660f99810bc9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_54337dc30d9bb2c3fadebc6909"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4675aad2c57a7a793d26afbae9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3cd818eaf734a9d8814843f119"`,
    );
    await queryRunner.query(`DROP TABLE "books"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8b0be371d28245da6e4f4b6187"`,
    );
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b5c7ea5019fe06321f73c3b5b2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ad02cc397f54be1386f17e43dc"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_741fd74eb8ae5649d29c3300fc"`,
    );
    await queryRunner.query(`DROP TABLE "borrow_transactions"`);
    await queryRunner.query(
      `DROP TYPE "public"."borrow_transactions_status_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7a6566dcc10c90181166f653fe"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5f0e31891d9951bf92fbcb6733"`,
    );
    await queryRunner.query(`DROP TABLE "reservations"`);
    await queryRunner.query(`DROP TYPE "public"."reservations_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0f57a0c3adbbfd460935b7b046"`,
    );
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
  }
}
