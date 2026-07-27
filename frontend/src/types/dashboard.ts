export interface AdminDashboard {
  totalUsers: number;
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  pendingBorrows: number;
  activeBorrows: number;
  overdueBorrows: number;
  pendingReservations: number;
  monthlyBorrows: {
    month: string;
    count: number;
  }[];
  borrowStatusBreakdown: {
    status: "PENDING" | "BORROWED" | "RETURNED" | "REJECTED" | "OVERDUE";
    count: number;
  }[];
}

export interface CacheStatus {
  configured: boolean;
  connected: boolean;
  ready: boolean;
}

export interface CacheLog {
  timestamp: string;
  event:
    | "CACHE HIT"
    | "CACHE MISS"
    | "CACHE SET"
    | "CACHE INVALIDATED"
    | "REDIS UNAVAILABLE";
  key: string;
}
