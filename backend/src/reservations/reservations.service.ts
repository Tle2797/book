import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { CacheService } from '../cache/cache.service';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { BorrowStatus, ReservationStatus } from '../common/enums';
import { User } from '../users/entities/user.entity';
import { CancelReservationDto } from './dto/cancel-reservation.dto';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationQueryDto } from './dto/reservation-query.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';
import { Reservation } from './entities/reservation.entity';
import { ReservationQueueService } from './reservation-queue.service';
import {
  ConfirmReservationResponse,
  PaginatedReservationsResponse,
  ReservationResponse,
} from './types/reservation-response.type';

const ACTIVE_RESERVATION_STATUSES: ReservationStatus[] = [
  ReservationStatus.WAITING,
  ReservationStatus.READY,
];

const ACTIVE_BORROW_STATUSES = [
  BorrowStatus.PENDING,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
] as const;

@Injectable()
export class ReservationsService {
  private readonly borrowLimit: number;

  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    private readonly dataSource: DataSource,
    private readonly queueService: ReservationQueueService,
    private readonly cacheService: CacheService,
    configService: ConfigService,
  ) {
    this.borrowLimit = configService.get<number>('BORROW_LIMIT', 5);
  }

  async create(
    userId: number,
    dto: CreateReservationDto,
  ): Promise<ReservationResponse> {
    await this.processExpirations();
    const reservationId = await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user?.isActive) {
        throw new ForbiddenException('บัญชีนี้ไม่สามารถจองหนังสือได้');
      }

      const book = await manager.findOne(Book, {
        where: { id: dto.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException('ไม่พบหนังสือที่ต้องการ');
      }

      const readyCount = await manager.countBy(Reservation, {
        bookId: book.id,
        status: ReservationStatus.READY,
      });
      const reservationPendingCount = await manager.countBy(BorrowTransaction, {
        bookId: book.id,
        status: BorrowStatus.PENDING,
        reservationId: Not(IsNull()),
      });
      if (book.availableQuantity - readyCount - reservationPendingCount > 0) {
        throw new ConflictException(
          'หนังสือยังมีเล่มว่าง กรุณาส่งคำขอยืมแทนการจอง',
        );
      }

      const duplicateReservation = await manager.findOneBy(Reservation, {
        userId,
        bookId: book.id,
        status: In([...ACTIVE_RESERVATION_STATUSES]),
      });
      if (duplicateReservation) {
        throw new ConflictException('คุณมีรายการจองหนังสือเล่มนี้อยู่แล้ว');
      }

      const duplicateBorrow = await manager.findOneBy(BorrowTransaction, {
        userId,
        bookId: book.id,
        status: In([...ACTIVE_BORROW_STATUSES]),
      });
      if (duplicateBorrow) {
        throw new ConflictException(
          'คุณมีคำขอหรือกำลังยืมหนังสือเล่มนี้อยู่แล้ว',
        );
      }

      const reservation = await manager.save(
        manager.create(Reservation, {
          userId,
          bookId: book.id,
          status: ReservationStatus.WAITING,
          reservedAt: new Date(),
          readyAt: null,
          expiresAt: null,
          cancelledReason: null,
        }),
      );
      return reservation.id;
    });

    await this.cacheService.invalidateBookCache(dto.bookId);
    return this.findOneForUser(reservationId, userId);
  }

  async findMy(userId: number): Promise<ReservationResponse[]> {
    await this.processExpirations();
    const reservations = await this.baseQuery()
      .where('reservation.userId = :userId', { userId })
      .orderBy(
        `CASE reservation.status
          WHEN 'READY' THEN 1
          WHEN 'WAITING' THEN 2
          ELSE 3
        END`,
        'ASC',
      )
      .addOrderBy('reservation.reservedAt', 'DESC')
      .getMany();
    return Promise.all(
      reservations.map((reservation) => this.toResponse(reservation)),
    );
  }

  async cancel(
    id: number,
    userId: number,
    dto: CancelReservationDto,
  ): Promise<ReservationResponse> {
    await this.dataSource.transaction(async (manager) => {
      const reservation = await this.findLocked(manager, id);
      if (reservation.userId !== userId) {
        throw new ForbiddenException('คุณไม่มีสิทธิ์ยกเลิกรายการจองนี้');
      }
      if (!ACTIVE_RESERVATION_STATUSES.includes(reservation.status)) {
        throw new ConflictException('ยกเลิกได้เฉพาะรายการที่รอคิวหรือพร้อมยืม');
      }

      const wasReady = reservation.status === ReservationStatus.READY;
      reservation.status = ReservationStatus.CANCELLED;
      reservation.cancelledReason = dto.reason || 'ผู้ใช้ยกเลิกรายการจอง';
      await manager.save(reservation);

      if (wasReady) {
        const book = await manager.findOne(Book, {
          where: { id: reservation.bookId },
          lock: { mode: 'pessimistic_write' },
        });
        if (book) {
          await this.queueService.promoteAvailableReservations(manager, book);
        }
      }
    });

    const response = await this.findOneForUser(id, userId);
    await this.cacheService.invalidateBookCache(response.bookId);
    return response;
  }

  async confirmBorrow(
    id: number,
    userId: number,
  ): Promise<ConfirmReservationResponse> {
    const result = await this.dataSource.transaction(async (manager) => {
      const reservation = await this.findLocked(manager, id);
      if (reservation.userId !== userId) {
        throw new ForbiddenException('คุณไม่มีสิทธิ์ยืนยันรายการจองนี้');
      }
      if (
        reservation.status === ReservationStatus.READY &&
        reservation.expiresAt &&
        reservation.expiresAt.getTime() <= Date.now()
      ) {
        reservation.status = ReservationStatus.EXPIRED;
        reservation.cancelledReason = 'หมดเวลายืนยันการยืม';
        await manager.save(reservation);
        const expiredBook = await manager.findOne(Book, {
          where: { id: reservation.bookId },
          lock: { mode: 'pessimistic_write' },
        });
        if (expiredBook) {
          await this.queueService.promoteAvailableReservations(
            manager,
            expiredBook,
          );
        }
        return { borrowId: null, expired: true };
      }
      if (reservation.status !== ReservationStatus.READY) {
        throw new ConflictException(
          'ยืนยันยืมได้เฉพาะรายการที่หนังสือพร้อมแล้ว',
        );
      }

      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user?.isActive) {
        throw new ForbiddenException('บัญชีนี้ไม่สามารถยืมหนังสือได้');
      }
      const book = await manager.findOne(Book, {
        where: { id: reservation.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException('ไม่พบหนังสือที่จอง');
      }
      if (book.availableQuantity <= 0) {
        throw new ConflictException('หนังสือยังไม่พร้อมสำหรับการยืม');
      }

      const duplicateBorrow = await manager.findOneBy(BorrowTransaction, {
        userId,
        bookId: book.id,
        status: In([...ACTIVE_BORROW_STATUSES]),
      });
      if (duplicateBorrow) {
        throw new ConflictException(
          'คุณมีคำขอหรือกำลังยืมหนังสือเล่มนี้อยู่แล้ว',
        );
      }

      await this.markUserOverdue(manager, userId);
      const overdueCount = await manager.countBy(BorrowTransaction, {
        userId,
        status: BorrowStatus.OVERDUE,
      });
      if (overdueCount > 0) {
        throw new ConflictException(
          'ไม่สามารถยืนยันยืมได้ เพราะมีหนังสือเกินกำหนด',
        );
      }
      const activeCount = await manager.countBy(BorrowTransaction, {
        userId,
        status: In([...ACTIVE_BORROW_STATUSES]),
      });
      if (activeCount >= this.borrowLimit) {
        throw new ConflictException(
          `ยืมและส่งคำขอได้สูงสุด ${this.borrowLimit} รายการ`,
        );
      }

      const borrow = await manager.save(
        manager.create(BorrowTransaction, {
          userId,
          bookId: book.id,
          adminId: null,
          reservationId: reservation.id,
          requestedAt: new Date(),
          status: BorrowStatus.PENDING,
          remark: 'สร้างจากรายการจอง',
        }),
      );
      reservation.status = ReservationStatus.COMPLETED;
      reservation.cancelledReason = null;
      await manager.save(reservation);
      return { borrowId: borrow.id, expired: false };
    });

    const reservation = await this.findOneForUser(id, userId);
    await this.cacheService.invalidateBookCache(reservation.bookId);
    if (result.expired || result.borrowId === null) {
      throw new ConflictException('รายการจองหมดเวลายืนยันแล้ว');
    }
    return {
      reservation,
      borrowId: result.borrowId,
    };
  }

  async findAll(
    query: ReservationQueryDto,
  ): Promise<PaginatedReservationsResponse> {
    await this.processExpirations();
    const builder = this.baseQuery();
    if (query.status) {
      builder.andWhere('reservation.status = :status', {
        status: query.status,
      });
    }
    if (query.search) {
      builder.andWhere(
        '(book.title ILIKE :search OR book.isbn ILIKE :search OR user.name ILIKE :search OR user.username ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const [reservations, total] = await builder
      .orderBy('reservation.reservedAt', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      data: await Promise.all(
        reservations.map((reservation) => this.toResponse(reservation)),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async updateStatus(
    id: number,
    dto: UpdateReservationStatusDto,
  ): Promise<ReservationResponse> {
    await this.dataSource.transaction(async (manager) => {
      const reservation = await this.findLocked(manager, id);
      if (!ACTIVE_RESERVATION_STATUSES.includes(reservation.status)) {
        throw new ConflictException(
          'รายการนี้สิ้นสุดแล้ว ไม่สามารถเปลี่ยนสถานะได้',
        );
      }
      if (
        ![ReservationStatus.CANCELLED, ReservationStatus.EXPIRED].includes(
          dto.status,
        )
      ) {
        throw new ConflictException(
          'แอดมินเปลี่ยนได้เฉพาะสถานะยกเลิกหรือหมดอายุ',
        );
      }

      const wasReady = reservation.status === ReservationStatus.READY;
      reservation.status = dto.status;
      reservation.cancelledReason =
        dto.reason ||
        (dto.status === ReservationStatus.EXPIRED
          ? 'แอดมินกำหนดให้หมดอายุ'
          : 'แอดมินยกเลิกรายการจอง');
      await manager.save(reservation);

      if (wasReady) {
        const book = await manager.findOne(Book, {
          where: { id: reservation.bookId },
          lock: { mode: 'pessimistic_write' },
        });
        if (book) {
          await this.queueService.promoteAvailableReservations(manager, book);
        }
      }
    });

    const response = await this.findOneForAdmin(id);
    await this.cacheService.invalidateBookCache(response.bookId);
    return response;
  }

  async findOneForAdmin(id: number): Promise<ReservationResponse> {
    return this.toResponse(await this.findRequiredWithRelations(id));
  }

  private async processExpirations(): Promise<void> {
    const expired = await this.dataSource.transaction((manager) =>
      this.queueService.expireReadyReservations(manager),
    );
    if (expired > 0) await this.cacheService.invalidateBookCache();
  }

  private async findOneForUser(
    id: number,
    userId: number,
  ): Promise<ReservationResponse> {
    const reservation = await this.baseQuery()
      .where('reservation.id = :id', { id })
      .andWhere('reservation.userId = :userId', { userId })
      .getOne();
    if (!reservation) {
      throw new NotFoundException('ไม่พบรายการจอง');
    }
    return this.toResponse(reservation);
  }

  private async findRequiredWithRelations(id: number): Promise<Reservation> {
    const reservation = await this.baseQuery()
      .where('reservation.id = :id', { id })
      .getOne();
    if (!reservation) {
      throw new NotFoundException('ไม่พบรายการจอง');
    }
    return reservation;
  }

  private async findLocked(
    manager: EntityManager,
    id: number,
  ): Promise<Reservation> {
    const reservation = await manager.findOne(Reservation, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!reservation) {
      throw new NotFoundException('ไม่พบรายการจอง');
    }
    return reservation;
  }

  private baseQuery() {
    return this.reservationRepository
      .createQueryBuilder('reservation')
      .innerJoinAndSelect('reservation.book', 'book')
      .innerJoinAndSelect('reservation.user', 'user');
  }

  private async markUserOverdue(
    manager: EntityManager,
    userId: number,
  ): Promise<void> {
    await manager
      .createQueryBuilder()
      .update(BorrowTransaction)
      .set({ status: BorrowStatus.OVERDUE })
      .where('user_id = :userId', { userId })
      .andWhere('status = :status', { status: BorrowStatus.BORROWED })
      .andWhere('due_date < :now', { now: new Date() })
      .execute();
  }

  private async toResponse(
    reservation: Reservation,
  ): Promise<ReservationResponse> {
    const queuePosition =
      reservation.status === ReservationStatus.WAITING
        ? await this.reservationRepository
            .createQueryBuilder('queued')
            .where('queued.bookId = :bookId', {
              bookId: reservation.bookId,
            })
            .andWhere('queued.status = :status', {
              status: ReservationStatus.WAITING,
            })
            .andWhere(
              '(queued.reservedAt < :reservedAt OR (queued.reservedAt = :reservedAt AND queued.id <= :id))',
              {
                reservedAt: reservation.reservedAt,
                id: reservation.id,
              },
            )
            .getCount()
        : null;

    return {
      id: reservation.id,
      userId: reservation.userId,
      bookId: reservation.bookId,
      status: reservation.status,
      reservedAt: reservation.reservedAt,
      readyAt: reservation.readyAt,
      expiresAt: reservation.expiresAt,
      cancelledReason: reservation.cancelledReason,
      queuePosition,
      book: {
        id: reservation.book.id,
        title: reservation.book.title,
        author: reservation.book.author,
        isbn: reservation.book.isbn,
        coverImage: reservation.book.coverImage,
        availableQuantity: reservation.book.availableQuantity,
        totalQuantity: reservation.book.totalQuantity,
      },
      user: {
        id: reservation.user.id,
        name: reservation.user.name,
        username: reservation.user.username,
        email: reservation.user.email,
        role: reservation.user.role,
      },
      createdAt: reservation.createdAt,
      updatedAt: reservation.updatedAt,
    };
  }
}
