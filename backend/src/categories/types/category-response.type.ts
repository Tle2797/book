export interface CategoryResponse {
  id: number;
  name: string;
  description: string | null;
  bookCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeleteCategoryResponse {
  message: string;
}
