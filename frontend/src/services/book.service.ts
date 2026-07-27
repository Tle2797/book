import { api } from "@/lib/api";
import type {
  Book,
  BookPayload,
  BookQuery,
  PaginatedBooks,
} from "@/types/book";

export const bookService = {
  async findAll(query: BookQuery = {}): Promise<PaginatedBooks> {
    const response = await api.get<PaginatedBooks>("/books", {
      params: query,
    });
    return response.data;
  },

  async findPopular(): Promise<Book[]> {
    const response = await api.get<Book[]>("/books/popular");
    return response.data;
  },

  async findOne(id: number): Promise<Book> {
    const response = await api.get<Book>(`/books/${id}`);
    return response.data;
  },

  async create(payload: BookPayload): Promise<Book> {
    const response = await api.post<Book>("/books", payload);
    return response.data;
  },

  async update(id: number, payload: BookPayload): Promise<Book> {
    const response = await api.patch<Book>(`/books/${id}`, payload);
    return response.data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/books/${id}`);
  },

  async uploadCover(id: number, file: File): Promise<Book> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post<Book>(`/books/${id}/cover`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  async removeCover(id: number): Promise<Book> {
    const response = await api.delete<Book>(`/books/${id}/cover`);
    return response.data;
  },
};
