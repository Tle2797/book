import { AdminReservationList } from "@/components/admin/admin-reservation-list";
import { AppShell } from "@/components/layout/app-shell";

export default function AdminReservationsPage() {
  return (
    <AppShell requireAdmin>
      <AdminReservationList />
    </AppShell>
  );
}
