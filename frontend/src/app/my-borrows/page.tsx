import { BookCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MemberPageHeader } from "@/components/layout/member-page-header";
import { MyBorrowList } from "@/components/borrows/my-borrow-list";
import { BORROW_DAYS } from "@/lib/library-policy";

export default function MyBorrowsPage() {
  return (
    <AppShell>
      <MemberPageHeader
        icon={BookCheck}
        eyebrow="รายการของฉัน"
        title="การยืมของฉัน"
        description={
          <>
          ดูคำขอรออนุมัติ หนังสือที่กำลังยืม และรายการเกินกำหนด
          </>
        }
      />
      <p className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-blue-800">
        ระยะเวลายืมมาตรฐาน {BORROW_DAYS} วัน
        นับจากวันที่แอดมินอนุมัติ กรุณาคืนภายในวันที่กำหนด
      </p>
      <MyBorrowList mode="active" />
    </AppShell>
  );
}
