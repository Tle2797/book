import type { ReservationStatus } from "@/types/reservation";

const styles: Record<ReservationStatus, string> = {
  WAITING: "bg-amber-50 text-amber-700",
  READY: "bg-emerald-50 text-emerald-700",
  COMPLETED: "bg-blue-50 text-blue-700",
  CANCELLED: "bg-slate-100 text-slate-600",
  EXPIRED: "bg-red-50 text-red-700",
};

const labels: Record<ReservationStatus, string> = {
  WAITING: "รอคิว",
  READY: "พร้อมยืม",
  COMPLETED: "ยืนยันแล้ว",
  CANCELLED: "ยกเลิก",
  EXPIRED: "หมดอายุ",
};

export function ReservationStatusBadge({
  status,
}: {
  status: ReservationStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
