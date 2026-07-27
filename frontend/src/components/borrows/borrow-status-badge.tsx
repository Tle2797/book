import type { BorrowStatus } from "@/types/borrow";

const statusConfig: Record<
  BorrowStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "รออนุมัติ",
    className: "bg-amber-50 text-amber-700",
  },
  BORROWED: {
    label: "กำลังยืม",
    className: "bg-blue-50 text-blue-700",
  },
  RETURNED: {
    label: "คืนแล้ว",
    className: "bg-emerald-50 text-emerald-700",
  },
  REJECTED: {
    label: "ถูกปฏิเสธ",
    className: "bg-red-50 text-red-700",
  },
  OVERDUE: {
    label: "เกินกำหนด",
    className: "bg-rose-100 text-rose-700",
  },
};

export function BorrowStatusBadge({ status }: { status: BorrowStatus }) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
