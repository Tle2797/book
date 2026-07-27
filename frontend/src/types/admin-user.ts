import type { AuthUser, Role } from "./auth";
import type { BorrowTransaction } from "./borrow";
import type { Reservation } from "./reservation";

export interface AdminUsersResponse {
  data: AuthUser[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminUserDetail {
  user: AuthUser;
  borrows: BorrowTransaction[];
  reservations: Reservation[];
}

export interface AdminUserQuery {
  search?: string;
  role?: Role;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminUpdateUserRequest {
  name: string;
  email: string;
  phone?: string;
  role: Role;
}

export interface AdminCreateUserRequest {
  name: string;
  username: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
  role: Role;
}

export interface AdminResetUserPasswordRequest {
  newPassword: string;
  confirmPassword: string;
}
