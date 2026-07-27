import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../books/entities/book.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { ReservationsModule } from '../reservations/reservations.module';
import { User } from '../users/entities/user.entity';
import { AdminBorrowsController } from './admin-borrows.controller';
import { BorrowsController } from './borrows.controller';
import { BorrowsService } from './borrows.service';
import { BorrowTransaction } from './entities/borrow-transaction.entity';

@Module({
  imports: [
    ReservationsModule,
    TypeOrmModule.forFeature([BorrowTransaction, Book, User, Notification]),
  ],
  controllers: [BorrowsController, AdminBorrowsController],
  providers: [BorrowsService],
  exports: [BorrowsService],
})
export class BorrowsModule {}
