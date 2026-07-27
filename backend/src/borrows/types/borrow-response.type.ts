import { BorrowStatus, Role } from '../../common/enums';

export interface BorrowBookResponse {
  id: number;
  title: string;
  author: string;
  isbn: string;
  coverImage: string | null;
  availableQuantity: number;
  totalQuantity: number;
}

export interface BorrowUserResponse {
  id: number;
  name: string;
  username: string;
  email: string;
  role: Role;
}

export interface BorrowResponse {
  id: number;
  userId: number;
  bookId: number;
  adminId: number | null;
  reservationId: number | null;
  requestedAt: Date;
  borrowDate: Date | null;
  dueDate: Date | null;
  returnDate: Date | null;
  status: BorrowStatus;
  remark: string | null;
  isDamaged: boolean;
  isLost: boolean;
  book: BorrowBookResponse;
  user: BorrowUserResponse;
  admin: BorrowUserResponse | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BorrowPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedBorrowsResponse {
  data: BorrowResponse[];
  meta: BorrowPaginationMeta;
}
