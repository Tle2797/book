import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Book } from '../../books/entities/book.entity';
import { BorrowStatus } from '../../common/enums';
import { User } from '../../users/entities/user.entity';
import { Reservation } from '../../reservations/entities/reservation.entity';

@Entity({ name: 'borrow_transactions' })
@Index(['userId', 'status'])
@Index(['bookId', 'status'])
export class BorrowTransaction {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId!: number;

  @Column({ name: 'book_id', type: 'integer' })
  bookId!: number;

  @Column({ name: 'admin_id', type: 'integer', nullable: true })
  adminId!: number | null;

  @Index({ unique: true })
  @Column({ name: 'reservation_id', type: 'integer', nullable: true })
  reservationId!: number | null;

  @Column({ name: 'requested_at', type: 'timestamptz' })
  requestedAt!: Date;

  @Column({ name: 'borrow_date', type: 'timestamptz', nullable: true })
  borrowDate!: Date | null;

  @Index()
  @Column({ name: 'due_date', type: 'timestamptz', nullable: true })
  dueDate!: Date | null;

  @Column({ name: 'return_date', type: 'timestamptz', nullable: true })
  returnDate!: Date | null;

  @Column({ type: 'enum', enum: BorrowStatus, default: BorrowStatus.PENDING })
  status!: BorrowStatus;

  @Column({ type: 'text', nullable: true })
  remark!: string | null;

  @Column({ name: 'is_damaged', type: 'boolean', default: false })
  isDamaged!: boolean;

  @Column({ name: 'is_lost', type: 'boolean', default: false })
  isLost!: boolean;

  @ManyToOne(() => User, (user) => user.borrows, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Book, (book) => book.borrows, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'book_id' })
  book!: Book;

  @ManyToOne(() => User, (user) => user.administeredBorrows, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'admin_id' })
  admin!: User | null;

  @ManyToOne(() => Reservation, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'reservation_id' })
  reservation!: Reservation | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
