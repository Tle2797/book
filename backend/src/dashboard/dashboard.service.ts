import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { CACHE_KEYS, CACHE_TTL } from '../cache/cache.constants';
import { CacheService } from '../cache/cache.service';
import { BorrowStatus, ReservationStatus, Role } from '../common/enums';
import { Reservation } from '../reservations/entities/reservation.entity';
import { User } from '../users/entities/user.entity';

export interface AdminDashboardResponse {
  totalUsers: number;
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  pendingBorrows: number;
  activeBorrows: number;
  overdueBorrows: number;
  pendingReservations: number;
  monthlyBorrows: {
    month: string;
    count: number;
  }[];
  borrowStatusBreakdown: {
    status: BorrowStatus;
    count: number;
  }[];
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
    @InjectRepository(BorrowTransaction)
    private readonly borrowRepository: Repository<BorrowTransaction>,
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    private readonly cacheService: CacheService,
  ) {}

  async getAdminDashboard(): Promise<AdminDashboardResponse> {
    const cached = await this.cacheService.get<AdminDashboardResponse>(
      CACHE_KEYS.DASHBOARD,
    );
    if (cached) return cached;

    const [
      totalUsers,
      bookSummary,
      pendingBorrows,
      activeBorrows,
      overdueBorrows,
      pendingReservations,
      monthlyRows,
      statusRows,
    ] = await Promise.all([
      this.userRepository.countBy({ role: Role.USER }),
      this.bookRepository
        .createQueryBuilder('book')
        .select('COUNT(book.id)::int', 'totalBooks')
        .addSelect('COALESCE(SUM(book.totalQuantity), 0)::int', 'totalCopies')
        .addSelect(
          'COALESCE(SUM(book.availableQuantity), 0)::int',
          'availableCopies',
        )
        .getRawOne<{
          totalBooks: number;
          totalCopies: number;
          availableCopies: number;
        }>(),
      this.borrowRepository.countBy({ status: BorrowStatus.PENDING }),
      this.borrowRepository.countBy({ status: BorrowStatus.BORROWED }),
      this.borrowRepository.countBy({ status: BorrowStatus.OVERDUE }),
      this.reservationRepository
        .createQueryBuilder('reservation')
        .where('reservation.status IN (:...statuses)', {
          statuses: [ReservationStatus.WAITING, ReservationStatus.READY],
        })
        .getCount(),
      this.borrowRepository
        .createQueryBuilder('borrow')
        .select(
          "TO_CHAR(DATE_TRUNC('month', borrow.requestedAt), 'YYYY-MM')",
          'month',
        )
        .addSelect('COUNT(borrow.id)::int', 'count')
        .where(
          "borrow.requestedAt >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months'",
        )
        .groupBy("DATE_TRUNC('month', borrow.requestedAt)")
        .orderBy("DATE_TRUNC('month', borrow.requestedAt)", 'ASC')
        .getRawMany<{ month: string; count: number | string }>(),
      this.borrowRepository
        .createQueryBuilder('borrow')
        .select('borrow.status', 'status')
        .addSelect('COUNT(borrow.id)::int', 'count')
        .groupBy('borrow.status')
        .getRawMany<{ status: BorrowStatus; count: number | string }>(),
    ]);

    const countsByMonth = new Map(
      monthlyRows.map((row) => [row.month, Number(row.count)]),
    );
    const now = new Date();
    const monthlyBorrows = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1),
      );
      const month = `${monthDate.getUTCFullYear()}-${String(
        monthDate.getUTCMonth() + 1,
      ).padStart(2, '0')}`;
      return { month, count: countsByMonth.get(month) ?? 0 };
    });
    const countsByStatus = new Map(
      statusRows.map((row) => [row.status, Number(row.count)]),
    );
    const borrowStatusBreakdown = Object.values(BorrowStatus).map((status) => ({
      status,
      count: countsByStatus.get(status) ?? 0,
    }));

    const response: AdminDashboardResponse = {
      totalUsers,
      totalBooks: Number(bookSummary?.totalBooks ?? 0),
      totalCopies: Number(bookSummary?.totalCopies ?? 0),
      availableCopies: Number(bookSummary?.availableCopies ?? 0),
      pendingBorrows,
      activeBorrows,
      overdueBorrows,
      pendingReservations,
      monthlyBorrows,
      borrowStatusBreakdown,
    };
    await this.cacheService.set(
      CACHE_KEYS.DASHBOARD,
      response,
      CACHE_TTL.DASHBOARD,
    );
    return response;
  }
}
