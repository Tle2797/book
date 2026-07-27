import { api } from "@/lib/api";
import type { Category, CategoryPayload } from "@/types/category";

export const categoryService = {
  async findAll(): Promise<Category[]> {
    const response = await api.get<Category[]>("/categories");
    return response.data;
  },

  async create(payload: CategoryPayload): Promise<Category> {
    const response = await api.post<Category>("/categories", payload);
    return response.data;
  },

  async update(id: number, payload: CategoryPayload): Promise<Category> {
    const response = await api.patch<Category>(`/categories/${id}`, payload);
    return response.data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};
