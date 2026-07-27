import { AdminBorrowList } from "@/components/admin/admin-borrow-list";
import { AppShell } from "@/components/layout/app-shell";

export default function BorrowRequestsPage() {
  return (
    <AppShell requireAdmin>
      <AdminBorrowList
        status="PENDING"
        title="คำขอยืมรออนุมัติ"
        description="ตรวจสอบและอนุมัติหรือปฏิเสธคำขอยืมของสมาชิก"
      />
    </AppShell>
  );
}
