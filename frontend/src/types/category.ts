export interface Category {
  id: number;
  name: string;
  description: string | null;
  bookCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryPayload {
  name: string;
  description?: string;
}
