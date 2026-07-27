import { AdminBorrowList } from "@/components/admin/admin-borrow-list";
import { AppShell } from "@/components/layout/app-shell";

export default function ActiveBorrowsPage() {
  return (
    <AppShell requireAdmin>
      <AdminBorrowList
        status="BORROWED"
        title="หนังสือที่กำลังยืม"
        description="ดูรายการที่อนุมัติแล้วและบันทึกรับคืนหนังสือ"
      />
    </AppShell>
  );
}
