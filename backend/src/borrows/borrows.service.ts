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
  LessThan,
  Not,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { CacheService } from '../cache/cache.service';
import {
  BorrowStatus,
  NotificationType,
  ReservationStatus,
} from '../common/enums';
import { Notification } from '../notifications/entities/notification.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { ReservationQueueService } from '../reservations/reservation-queue.service';
import { User } from '../users/entities/user.entity';
import { BorrowQueryDto } from './dto/borrow-query.dto';
import { CreateBorrowDto } from './dto/create-borrow.dto';
import { RejectBorrowDto } from './dto/reject-borrow.dto';
import { ReturnBorrowDto } from './dto/return-borrow.dto';
import { BorrowTransaction } from './entities/borrow-transaction.entity';
import {
  BorrowResponse,
  PaginatedBorrowsResponse,
} from './types/borrow-response.type';

const ACTIVE_BORROW_STATUSES = [
  BorrowStatus.PENDING,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
] as const;

@Injectable()
export class BorrowsService {
  private readonly borrowLimit: number;
  private readonly borrowDays: number;

  constructor(
    @InjectRepository(BorrowTransaction)
    private readonly borrowRepository: Repository<BorrowTransaction>,
    private readonly dataSource: DataSource,
    private readonly reservationQueueService: ReservationQueueService,
    private readonly cacheService: CacheService,
    configService: ConfigService,
  ) {
    this.borrowLimit = configService.get<number>('BORROW_LIMIT', 5);
    this.borrowDays = configService.get<number>('BORROW_DAYS', 7);
  }

  async create(userId: number, dto: CreateBorrowDto): Promise<BorrowResponse> {
    await this.dataSource.transaction((manager) =>
      this.reservationQueueService.expireReadyReservations(manager, dto.bookId),
    );
    const borrowId = await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user?.isActive) {
        throw new ForbiddenException('บัญชีนี้ไม่สามารถยืมหนังสือได้');
      }
      await this.markUserOverdueTransactions(manager, userId);

      const book = await manager.findOne(Book, {
        where: { id: dto.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException('ไม่พบหนังสือที่ต้องการ');
      }
      const readyReservationCount = await manager.countBy(Reservation, {
        bookId: book.id,
        status: ReservationStatus.READY,
      });
      const reservationPendingCount = await manager.countBy(BorrowTransaction, {
        bookId: book.id,
        status: BorrowStatus.PENDING,
        reservationId: Not(IsNull()),
      });
      if (
        book.availableQuantity -
          readyReservationCount -
          reservationPendingCount <=
        0
      ) {
        throw new ConflictException(
          readyReservationCount > 0 || reservationPendingCount > 0
            ? 'หนังสือเล่มที่ว่างถูกจัดสรรให้คิวจองแล้ว'
            : 'หนังสือไม่มีเล่มว่าง กรุณาจองเพื่อเข้าคิว',
        );
      }

      const duplicate = await manager.findOneBy(BorrowTransaction, {
        userId,
        bookId: dto.bookId,
        status: In([
          BorrowStatus.PENDING,
          BorrowStatus.BORROWED,
          BorrowStatus.OVERDUE,
        ]),
      });
      if (duplicate) {
        throw new ConflictException(
          'คุณมีคำขอหรือกำลังยืมหนังสือเล่มนี้อยู่แล้ว',
        );
      }

      const overdueCount = await manager.countBy(BorrowTransaction, {
        userId,
        status: BorrowStatus.OVERDUE,
      });
      if (overdueCount > 0) {
        throw new ConflictException(
          'ไม่สามารถส่งคำขอใหม่ได้ เพราะมีหนังสือเกินกำหนด',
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
          bookId: dto.bookId,
          adminId: null,
          reservationId: null,
          requestedAt: new Date(),
          status: BorrowStatus.PENDING,
          remark: dto.remark || null,
        }),
      );
      return borrow.id;
    });

    await this.cacheService.invalidateBookCache(dto.bookId);
    return this.findOneForUser(borrowId, userId);
  }

  async findMyActive(userId: number): Promise<BorrowResponse[]> {
    await this.markOverdueTransactions();
    const borrows = await this.baseQuery()
      .where('borrow.userId = :userId', { userId })
      .andWhere('borrow.status IN (:...statuses)', {
        statuses: [...ACTIVE_BORROW_STATUSES],
      })
      .orderBy('borrow.requestedAt', 'DESC')
      .getMany();
    return borrows.map((borrow) => this.toResponse(borrow));
  }

  async findMyHistory(userId: number): Promise<BorrowResponse[]> {
    const borrows = await this.baseQuery()
      .where('borrow.userId = :userId', { userId })
      .andWhere('borrow.status IN (:...statuses)', {
        statuses: [BorrowStatus.RETURNED, BorrowStatus.REJECTED],
      })
      .orderBy('borrow.updatedAt', 'DESC')
      .getMany();
    return borrows.map((borrow) => this.toResponse(borrow));
  }

  async findAll(query: BorrowQueryDto): Promise<PaginatedBorrowsResponse> {
    await this.markOverdueTransactions();
    const builder = this.baseQuery();

    if (query.status) {
      builder.andWhere('borrow.status = :status', { status: query.status });
    }
    if (query.search) {
      builder.andWhere(
        '(book.title ILIKE :search OR book.isbn ILIKE :search OR user.name ILIKE :search OR user.username ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const [borrows, total] = await builder
      .orderBy('borrow.requestedAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return {
      data: borrows.map((borrow) => this.toResponse(borrow)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async findOneForAdmin(id: number): Promise<BorrowResponse> {
    return this.toResponse(await this.findRequiredWithRelations(id));
  }

  async approve(id: number, adminId: number): Promise<BorrowResponse> {
    await this.dataSource.transaction(async (manager) => {
      const borrow = await this.findLockedBorrow(manager, id);
      if (borrow.status !== BorrowStatus.PENDING) {
        throw new ConflictException('รายการนี้ไม่ได้อยู่ในสถานะรออนุมัติ');
      }

      const user = await manager.findOne(User, {
        where: { id: borrow.userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user?.isActive) {
        throw new ConflictException('บัญชีผู้ใช้ถูกระงับ ไม่สามารถอนุมัติได้');
      }
      await this.markUserOverdueTransactions(manager, borrow.userId);
      const overdueCount = await manager.countBy(BorrowTransaction, {
        userId: borrow.userId,
        status: BorrowStatus.OVERDUE,
      });
      if (overdueCount > 0) {
        throw new ConflictException(
          'ผู้ใช้มีหนังสือเกินกำหนด ไม่สามารถอนุมัติรายการใหม่ได้',
        );
      }

      const book = await manager.findOne(Book, {
        where: { id: borrow.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException('ไม่พบหนังสือที่ต้องการ');
      }
      if (book.availableQuantity <= 0) {
        throw new ConflictException('หนังสือไม่มีเล่มว่างสำหรับอนุมัติ');
      }

      const now = new Date();
      borrow.status = BorrowStatus.BORROWED;
      borrow.adminId = adminId;
      borrow.borrowDate = now;
      borrow.dueDate = new Date(
        now.getTime() + this.borrowDays * 24 * 60 * 60 * 1_000,
      );
      book.availableQuantity -= 1;
      book.borrowCount += 1;

      await manager.save([borrow, book]);
      await this.createNotification(
        manager,
        borrow.userId,
        'คำขอยืมได้รับการอนุมัติ',
        `คำขอยืมหนังสือ “${book.title}” ได้รับการอนุมัติแล้ว ยืมได้ ${this.borrowDays} วัน`,
        NotificationType.BORROW_APPROVED,
      );
    });

    const response = await this.findOneForAdmin(id);
    await this.cacheService.invalidateBookCache(response.bookId);
    return response;
  }

  async reject(
    id: number,
    adminId: number,
    dto: RejectBorrowDto,
  ): Promise<BorrowResponse> {
    await this.dataSource.transaction(async (manager) => {
      const borrow = await this.findLockedBorrow(manager, id);
      if (borrow.status !== BorrowStatus.PENDING) {
        throw new ConflictException('รายการนี้ไม่ได้อยู่ในสถานะรออนุมัติ');
      }

      const book = await manager.findOne(Book, {
        where: { id: borrow.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException('ไม่พบหนังสือที่ต้องการ');
      }

      borrow.status = BorrowStatus.REJECTED;
      borrow.adminId = adminId;
      borrow.remark = dto.reason;
      await manager.save(borrow);
      await this.createNotification(
        manager,
        borrow.userId,
        'คำขอยืมไม่ได้รับการอนุมัติ',
        `คำขอยืมหนังสือ “${book.title}” ถูกปฏิเสธ: ${dto.reason}`,
        NotificationType.BORROW_REJECTED,
      );
      if (borrow.reservationId) {
        await this.reservationQueueService.promoteAvailableReservations(
          manager,
          book,
        );
      }
    });

    const response = await this.findOneForAdmin(id);
    await this.cacheService.invalidateBookCache(response.bookId);
    return response;
  }

  async returnBook(
    id: number,
    adminId: number,
    dto: ReturnBorrowDto,
  ): Promise<BorrowResponse> {
    await this.dataSource.transaction(async (manager) => {
      const borrow = await this.findLockedBorrow(manager, id);
      if (
        ![BorrowStatus.BORROWED, BorrowStatus.OVERDUE].includes(borrow.status)
      ) {
        throw new ConflictException(
          'รับคืนได้เฉพาะรายการที่กำลังยืมหรือเกินกำหนด',
        );
      }

      const book = await manager.findOne(Book, {
        where: { id: borrow.bookId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!book) {
        throw new NotFoundException('ไม่พบหนังสือที่ต้องการ');
      }
      if (book.availableQuantity >= book.totalQuantity) {
        throw new ConflictException('จำนวนหนังสือว่างไม่ถูกต้อง');
      }

      borrow.status = BorrowStatus.RETURNED;
      borrow.adminId = adminId;
      borrow.returnDate = new Date();
      borrow.remark = dto.remark || borrow.remark;
      borrow.isDamaged = dto.isDamaged;
      borrow.isLost = dto.isLost;
      book.availableQuantity += 1;

      await manager.save([borrow, book]);
      await this.createNotification(
        manager,
        borrow.userId,
        'รับคืนหนังสือเรียบร้อยแล้ว',
        `หนังสือ “${book.title}” ถูกบันทึกรับคืนแล้ว`,
        NotificationType.GENERAL,
      );
      await this.reservationQueueService.promoteAvailableReservations(
        manager,
        book,
      );
    });

    const response = await this.findOneForAdmin(id);
    await this.cacheService.invalidateBookCache(response.bookId);
    return response;
  }

  private async findOneForUser(
    id: number,
    userId: number,
  ): Promise<BorrowResponse> {
    const borrow = await this.baseQuery()
      .where('borrow.id = :id', { id })
      .andWhere('borrow.userId = :userId', { userId })
      .getOne();
    if (!borrow) {
      throw new NotFoundException('ไม่พบรายการยืม');
    }
    return this.toResponse(borrow);
  }

  private async findRequiredWithRelations(
    id: number,
  ): Promise<BorrowTransaction> {
    const borrow = await this.baseQuery()
      .where('borrow.id = :id', { id })
      .getOne();
    if (!borrow) {
      throw new NotFoundException('ไม่พบรายการยืม');
    }
    return borrow;
  }

  private async findLockedBorrow(
    manager: EntityManager,
    id: number,
  ): Promise<BorrowTransaction> {
    const borrow = await manager.findOne(BorrowTransaction, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!borrow) {
      throw new NotFoundException('ไม่พบรายการยืม');
    }
    return borrow;
  }

  private baseQuery(): SelectQueryBuilder<BorrowTransaction> {
    return this.borrowRepository
      .createQueryBuilder('borrow')
      .innerJoinAndSelect('borrow.book', 'book')
      .innerJoinAndSelect('borrow.user', 'user')
      .leftJoinAndSelect('borrow.admin', 'admin');
  }

  private async markOverdueTransactions(): Promise<void> {
    await this.borrowRepository.update(
      {
        status: BorrowStatus.BORROWED,
        dueDate: LessThan(new Date()),
      },
      { status: BorrowStatus.OVERDUE },
    );
  }

  private async markUserOverdueTransactions(
    manager: EntityManager,
    userId: number,
  ): Promise<void> {
    await manager.update(
      BorrowTransaction,
      {
        userId,
        status: BorrowStatus.BORROWED,
        dueDate: LessThan(new Date()),
      },
      { status: BorrowStatus.OVERDUE },
    );
  }

  private createNotification(
    manager: EntityManager,
    userId: number,
    title: string,
    message: string,
    type: NotificationType,
  ): Promise<Notification> {
    return manager.save(
      manager.create(Notification, {
        userId,
        title,
        message,
        type,
        isRead: false,
      }),
    );
  }

  private toResponse(borrow: BorrowTransaction): BorrowResponse {
    const toUserResponse = (user: User) => ({
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
    });

    return {
      id: borrow.id,
      userId: borrow.userId,
      bookId: borrow.bookId,
      adminId: borrow.adminId,
      reservationId: borrow.reservationId,
      requestedAt: borrow.requestedAt,
      borrowDate: borrow.borrowDate,
      dueDate: borrow.dueDate,
      returnDate: borrow.returnDate,
      status: borrow.status,
      remark: borrow.remark,
      isDamaged: borrow.isDamaged,
      isLost: borrow.isLost,
      book: {
        id: borrow.book.id,
        title: borrow.book.title,
        author: borrow.book.author,
        isbn: borrow.book.isbn,
        coverImage: borrow.book.coverImage,
        availableQuantity: borrow.book.availableQuantity,
        totalQuantity: borrow.book.totalQuantity,
      },
      user: toUserResponse(borrow.user),
      admin: borrow.admin ? toUserResponse(borrow.admin) : null,
      createdAt: borrow.createdAt,
      updatedAt: borrow.updatedAt,
    };
  }
}
