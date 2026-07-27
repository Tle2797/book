import { api } from "@/lib/api";
import type {
  AdminBorrowQuery,
  BorrowTransaction,
  PaginatedBorrows,
  ReturnBorrowPayload,
} from "@/types/borrow";

export const borrowService = {
  async create(bookId: number, remark?: string): Promise<BorrowTransaction> {
    const response = await api.post<BorrowTransaction>("/borrows", {
      bookId,
      remark: remark || undefined,
    });
    return response.data;
  },

  async findMyActive(): Promise<BorrowTransaction[]> {
    const response = await api.get<BorrowTransaction[]>("/borrows/my");
    return response.data;
  },

  async findMyHistory(): Promise<BorrowTransaction[]> {
    const response = await api.get<BorrowTransaction[]>(
      "/borrows/my/history",
    );
    return response.data;
  },

  async findAll(query: AdminBorrowQuery): Promise<PaginatedBorrows> {
    const response = await api.get<PaginatedBorrows>("/admin/borrows", {
      params: query,
    });
    return response.data;
  },

  async approve(id: number): Promise<BorrowTransaction> {
    const response = await api.patch<BorrowTransaction>(
      `/admin/borrows/${id}/approve`,
    );
    return response.data;
  },

  async reject(id: number, reason: string): Promise<BorrowTransaction> {
    const response = await api.patch<BorrowTransaction>(
      `/admin/borrows/${id}/reject`,
      { reason },
    );
    return response.data;
  },

  async returnBook(
    id: number,
    payload: ReturnBorrowPayload,
  ): Promise<BorrowTransaction> {
    const response = await api.patch<BorrowTransaction>(
      `/admin/borrows/${id}/return`,
      payload,
    );
    return response.data;
  },
};
