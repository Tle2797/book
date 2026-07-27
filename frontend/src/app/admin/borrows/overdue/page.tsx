import { AdminBorrowList } from "@/components/admin/admin-borrow-list";
import { AppShell } from "@/components/layout/app-shell";

export default function OverdueBorrowsPage() {
  return (
    <AppShell requireAdmin>
      <AdminBorrowList
        status="OVERDUE"
        title="หนังสือเกินกำหนด"
        description="ติดตามรายการที่เลยกำหนดคืนและบันทึกรับคืน"
        showCover={false}
      />
    </AppShell>
  );
}
