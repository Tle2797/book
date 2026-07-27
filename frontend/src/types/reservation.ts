import type { BorrowBook, BorrowUser } from "./borrow";

export type ReservationStatus =
  | "WAITING"
  | "READY"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export interface Reservation {
  id: number;
  userId: number;
  bookId: number;
  status: ReservationStatus;
  reservedAt: string;
  readyAt: string | null;
  expiresAt: string | null;
  cancelledReason: string | null;
  queuePosition: number | null;
  book: BorrowBook;
  user: BorrowUser;
  createdAt: string;
  updatedAt: string;
}

export interface ConfirmReservationResult {
  reservation: Reservation;
  borrowId: number;
}

export interface PaginatedReservations {
  data: Reservation[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminReservationQuery {
  status?: ReservationStatus;
  search?: string;
  page?: number;
  limit?: number;
}
