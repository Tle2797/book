export type BookSort = "newest" | "title" | "popular";

export interface BookCategory {
  id: number;
  name: string;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  publisher: string | null;
  description: string | null;
  coverImage: string | null;
  totalQuantity: number;
  availableQuantity: number;
  borrowCount: number;
  activeReservationCount: number;
  categoryId: number;
  category: BookCategory;
  createdAt: string;
  updatedAt: string;
}

export interface BookPayload {
  title: string;
  author: string;
  isbn: string;
  publisher?: string;
  description?: string;
  totalQuantity: number;
  categoryId: number;
}

export interface BookQuery {
  search?: string;
  categoryId?: number;
  availableOnly?: boolean;
  availability?: "available" | "unavailable";
  sort?: BookSort;
  page?: number;
  limit?: number;
}

export interface BookPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedBooks {
  data: Book[];
  meta: BookPaginationMeta;
}
