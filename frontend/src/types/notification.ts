export type NotificationType =
  | "BORROW_APPROVED"
  | "BORROW_REJECTED"
  | "BORROW_DUE_SOON"
  | "BORROW_OVERDUE"
  | "RESERVATION_READY"
  | "PASSWORD_CHANGED"
  | "PROFILE_UPDATED"
  | "GENERAL";

export interface Notification {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationList {
  data: Notification[];
  unreadCount: number;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
