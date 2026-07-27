import { api } from "@/lib/api";
import type {
  AdminReservationQuery,
  ConfirmReservationResult,
  PaginatedReservations,
  Reservation,
  ReservationStatus,
} from "@/types/reservation";

export const reservationService = {
  async create(bookId: number): Promise<Reservation> {
    const response = await api.post<Reservation>("/reservations", { bookId });
    return response.data;
  },

  async findMy(): Promise<Reservation[]> {
    const response = await api.get<Reservation[]>("/reservations/my");
    return response.data;
  },

  async cancel(id: number, reason?: string): Promise<Reservation> {
    const response = await api.patch<Reservation>(
      `/reservations/${id}/cancel`,
      { reason: reason || undefined },
    );
    return response.data;
  },

  async confirmBorrow(id: number): Promise<ConfirmReservationResult> {
    const response = await api.patch<ConfirmReservationResult>(
      `/reservations/${id}/confirm-borrow`,
    );
    return response.data;
  },

  async findAll(
    query: AdminReservationQuery,
  ): Promise<PaginatedReservations> {
    const response = await api.get<PaginatedReservations>(
      "/admin/reservations",
      { params: query },
    );
    return response.data;
  },

  async updateStatus(
    id: number,
    status: Extract<ReservationStatus, "CANCELLED" | "EXPIRED">,
    reason?: string,
  ): Promise<Reservation> {
    const response = await api.patch<Reservation>(
      `/admin/reservations/${id}/status`,
      { status, reason: reason || undefined },
    );
    return response.data;
  },
};
