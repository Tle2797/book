import { api } from "@/lib/api";
import type {
  Notification,
  NotificationList,
  NotificationType,
} from "@/types/notification";

export const notificationService = {
  async findMine(params?: {
    unreadOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<NotificationList> {
    const response = await api.get<NotificationList>("/notifications", {
      params,
    });
    return response.data;
  },

  async markRead(id: number): Promise<Notification> {
    const response = await api.patch<Notification>(
      `/notifications/${id}/read`,
    );
    return response.data;
  },

  async markAllRead(): Promise<void> {
    await api.patch("/notifications/read-all");
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/notifications/${id}`);
  },

  async send(payload: {
    userId?: number;
    title: string;
    message: string;
    type?: NotificationType;
  }): Promise<{ sent: number }> {
    const response = await api.post<{ sent: number }>(
      "/admin/notifications",
      payload,
    );
    return response.data;
  },
};
