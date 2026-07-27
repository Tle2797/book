import { History } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MemberPageHeader } from "@/components/layout/member-page-header";
import { MyBorrowList } from "@/components/borrows/my-borrow-list";

export default function BorrowHistoryPage() {
  return (
    <AppShell>
      <MemberPageHeader
        icon={History}
        eyebrow="ประวัติรายการ"
        title="ประวัติการยืม–คืน"
        description={
          <>
          รายการที่คืนแล้วและคำขอที่ไม่ได้รับการอนุมัติ
          </>
        }
      />
      <MyBorrowList mode="history" />
    </AppShell>
  );
}
