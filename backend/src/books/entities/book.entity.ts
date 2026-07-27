import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VirtualColumn,
} from 'typeorm';
import { BorrowTransaction } from '../../borrows/entities/borrow-transaction.entity';
import { Category } from '../../categories/entities/category.entity';
import { Reservation } from '../../reservations/entities/reservation.entity';

@Entity({ name: 'books' })
@Check('"total_quantity" >= 0')
@Check('"available_quantity" >= 0')
@Check('"available_quantity" <= "total_quantity"')
@Check('"borrow_count" >= 0')
export class Book {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Index()
  @Column({ type: 'varchar', length: 180 })
  author!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 20 })
  isbn!: string;

  @Column({ type: 'varchar', length: 180, nullable: true })
  publisher!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'cover_image', type: 'varchar', length: 500, nullable: true })
  coverImage!: string | null;

  @Column({ name: 'total_quantity', type: 'integer', default: 0 })
  totalQuantity!: number;

  @Column({ name: 'available_quantity', type: 'integer', default: 0 })
  availableQuantity!: number;

  @Column({ name: 'borrow_count', type: 'integer', default: 0 })
  borrowCount!: number;

  @Index()
  @Column({ name: 'category_id', type: 'integer' })
  categoryId!: number;

  @ManyToOne(() => Category, (category) => category.books, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'category_id' })
  category!: Category;

  @OneToMany(() => BorrowTransaction, (borrow) => borrow.book)
  borrows!: BorrowTransaction[];

  @OneToMany(() => Reservation, (reservation) => reservation.book)
  reservations!: Reservation[];

  @VirtualColumn({
    type: 'integer',
    query: (alias) =>
      `(SELECT COUNT(*) FROM "reservations" "active_reservation" WHERE "active_reservation"."book_id" = ${alias}."id" AND "active_reservation"."status" IN ('WAITING', 'READY'))`,
  })
  activeReservationCount!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
