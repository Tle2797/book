export type BorrowStatus =
  | "PENDING"
  | "BORROWED"
  | "RETURNED"
  | "REJECTED"
  | "OVERDUE";

export interface BorrowBook {
  id: number;
  title: string;
  author: string;
  isbn: string;
  coverImage: string | null;
  availableQuantity: number;
  totalQuantity: number;
}

export interface BorrowUser {
  id: number;
  name: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
}

export interface BorrowTransaction {
  id: number;
  userId: number;
  bookId: number;
  adminId: number | null;
  reservationId: number | null;
  requestedAt: string;
  borrowDate: string | null;
  dueDate: string | null;
  returnDate: string | null;
  status: BorrowStatus;
  remark: string | null;
  isDamaged: boolean;
  isLost: boolean;
  book: BorrowBook;
  user: BorrowUser;
  admin: BorrowUser | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedBorrows {
  data: BorrowTransaction[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminBorrowQuery {
  status?: BorrowStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ReturnBorrowPayload {
  remark?: string;
  isDamaged: boolean;
  isLost: boolean;
}
