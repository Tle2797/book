import { api } from "@/lib/api";
import type {
  AdminDashboard,
  CacheLog,
  CacheStatus,
} from "@/types/dashboard";

export const dashboardService = {
  async getAdmin(): Promise<AdminDashboard> {
    const response = await api.get<AdminDashboard>("/admin/dashboard");
    return response.data;
  },

  async getCacheStatus(): Promise<CacheStatus> {
    const response = await api.get<CacheStatus>("/admin/system/cache/status");
    return response.data;
  },

  async getCacheLogs(): Promise<CacheLog[]> {
    const response = await api.get<CacheLog[]>("/admin/system/cache/logs");
    return response.data;
  },

  async clearBookCache(): Promise<void> {
    await api.delete("/admin/system/cache/books");
  },
};
