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
import { ReservationStatus } from '../../common/enums';
import { User } from '../../users/entities/user.entity';

@Entity({ name: 'reservations' })
@Index(['bookId', 'status', 'reservedAt'])
@Index(['userId', 'status'])
export class Reservation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId!: number;

  @Column({ name: 'book_id', type: 'integer' })
  bookId!: number;

  @Column({
    type: 'enum',
    enum: ReservationStatus,
    default: ReservationStatus.WAITING,
  })
  status!: ReservationStatus;

  @Column({ name: 'reserved_at', type: 'timestamptz' })
  reservedAt!: Date;

  @Column({ name: 'ready_at', type: 'timestamptz', nullable: true })
  readyAt!: Date | null;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @Column({ name: 'cancelled_reason', type: 'text', nullable: true })
  cancelledReason!: string | null;

  @ManyToOne(() => User, (user) => user.reservations, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Book, (book) => book.reservations, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'book_id' })
  book!: Book;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
