import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../books/entities/book.entity';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { User } from '../users/entities/user.entity';
import { AdminReservationsController } from './admin-reservations.controller';
import { Reservation } from './entities/reservation.entity';
import { ReservationQueueService } from './reservation-queue.service';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Reservation,
      Book,
      User,
      BorrowTransaction,
      Notification,
    ]),
  ],
  controllers: [ReservationsController, AdminReservationsController],
  providers: [ReservationsService, ReservationQueueService],
  exports: [ReservationsService, ReservationQueueService],
})
export class ReservationsModule {}
