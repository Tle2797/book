import { Bookmark } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MemberPageHeader } from "@/components/layout/member-page-header";
import { MyReservationList } from "@/components/reservations/my-reservation-list";
import {
  BORROW_DAYS,
  RESERVATION_READY_HOURS,
} from "@/lib/library-policy";

export default function MyReservationsPage() {
  return (
    <AppShell>
      <MemberPageHeader
        icon={Bookmark}
        eyebrow="คิวหนังสือ"
        title="การจองของฉัน"
        description={
          <>
          ดูลำดับคิว ยืนยันยืมเมื่อหนังสือพร้อม หรือยกเลิกรายการจอง
          เมื่อหนังสือพร้อมต้องยืนยันภายใน {RESERVATION_READY_HOURS} ชั่วโมง
          และเมื่อแอดมินอนุมัติแล้วจะยืมได้ {BORROW_DAYS} วัน
          </>
        }
      />
      <MyReservationList />
    </AppShell>
  );
}
