import { AdminBorrowList } from "@/components/admin/admin-borrow-list";
import { AppShell } from "@/components/layout/app-shell";

export default function ReturnedBorrowsPage() {
  return (
    <AppShell requireAdmin>
      <AdminBorrowList
        status="RETURNED"
        title="ประวัติรับคืนหนังสือ"
        description="ตรวจสอบรายการที่บันทึกรับคืนเรียบร้อยแล้ว"
      />
    </AppShell>
  );
}
