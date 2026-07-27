import { Category } from '../../categories/entities/category.entity';

export interface BookResponse {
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
  category: Pick<Category, 'id' | 'name'>;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedBooksResponse {
  data: BookResponse[];
  meta: BookPaginationMeta;
}

export interface DeleteBookResponse {
  message: string;
}
