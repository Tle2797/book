import { ReservationStatus, Role } from '../../common/enums';

export interface ReservationResponse {
  id: number;
  userId: number;
  bookId: number;
  status: ReservationStatus;
  reservedAt: Date;
  readyAt: Date | null;
  expiresAt: Date | null;
  cancelledReason: string | null;
  queuePosition: number | null;
  book: {
    id: number;
    title: string;
    author: string;
    isbn: string;
    coverImage: string | null;
    availableQuantity: number;
    totalQuantity: number;
  };
  user: {
    id: number;
    name: string;
    username: string;
    email: string;
    role: Role;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedReservationsResponse {
  data: ReservationResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ConfirmReservationResponse {
  reservation: ReservationResponse;
  borrowId: number;
}
