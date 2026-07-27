import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EntityManager, IsNull, Not } from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { BorrowStatus } from '../common/enums';
import { NotificationType, ReservationStatus } from '../common/enums';
import { Notification } from '../notifications/entities/notification.entity';
import { Reservation } from './entities/reservation.entity';

@Injectable()
export class ReservationQueueService {
  private readonly readyHours: number;

  constructor(configService: ConfigService) {
    this.readyHours = configService.get<number>('RESERVATION_READY_HOURS', 24);
  }

  async expireReadyReservations(
    manager: EntityManager,
    bookId?: number,
  ): Promise<number> {
    const builder = manager
      .getRepository(Reservation)
      .createQueryBuilder('reservation')
      .setLock('pessimistic_write')
      .where('reservation.status = :status', {
        status: ReservationStatus.READY,
      })
      .andWhere('reservation.expiresAt <= :now', { now: new Date() });
    if (bookId) {
      builder.andWhere('reservation.bookId = :bookId', { bookId });
    }
    const reservations = await builder.getMany();

    if (reservations.length === 0) {
      return 0;
    }

    for (const reservation of reservations) {
      reservation.status = ReservationStatus.EXPIRED;
      reservation.cancelledReason = 'หมดเวลายืนยันการยืม';
    }
    await manager.save(reservations);

    for (const affectedBookId of new Set(
      reservations.map((reservation) => reservation.bookId),
    )) {
      const book = await manager.findOne(Book, {
        where: { id: affectedBookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (book) {
        await this.promoteAvailableReservations(manager, book);
      }
    }

    return reservations.length;
  }

  async promoteAvailableReservations(
    manager: EntityManager,
    book: Book,
  ): Promise<Reservation[]> {
    const readyCount = await manager.countBy(Reservation, {
      bookId: book.id,
      status: ReservationStatus.READY,
    });
    const reservationPendingCount = await manager.countBy(BorrowTransaction, {
      bookId: book.id,
      status: BorrowStatus.PENDING,
      reservationId: Not(IsNull()),
    });
    let freeSlots = Math.max(
      book.availableQuantity - readyCount - reservationPendingCount,
      0,
    );
    const promoted: Reservation[] = [];

    while (freeSlots > 0) {
      const next = await manager
        .getRepository(Reservation)
        .createQueryBuilder('reservation')
        .setLock('pessimistic_write')
        .where('reservation.bookId = :bookId', { bookId: book.id })
        .andWhere('reservation.status = :status', {
          status: ReservationStatus.WAITING,
        })
        .orderBy('reservation.reservedAt', 'ASC')
        .addOrderBy('reservation.id', 'ASC')
        .getOne();

      if (!next) {
        break;
      }

      const now = new Date();
      next.status = ReservationStatus.READY;
      next.readyAt = now;
      next.expiresAt = new Date(
        now.getTime() + this.readyHours * 60 * 60 * 1_000,
      );
      next.cancelledReason = null;
      await manager.save(next);
      await manager.save(
        manager.create(Notification, {
          userId: next.userId,
          title: 'หนังสือที่จองพร้อมให้ยืมแล้ว',
          message: `หนังสือ “${book.title}” พร้อมให้ยืม กรุณายืนยันภายใน ${this.readyHours} ชั่วโมง`,
          type: NotificationType.RESERVATION_READY,
          isRead: false,
        }),
      );
      promoted.push(next);
      freeSlots -= 1;
    }

    return promoted;
  }
}
