"use client";

import { BookOpen, CalendarClock, Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatThaiDate } from "@/components/borrows/my-borrow-list";
import { ReservationStatusBadge } from "@/components/reservations/reservation-status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { reservationService } from "@/services/reservation.service";
import type { Reservation } from "@/types/reservation";

type Action = { type: "cancel" | "confirm"; item: Reservation } | null;

export function MyReservationList() {
  const [items, setItems] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<Action>(null);
  const [isActing, setIsActing] = useState(false);

  useEffect(() => {
    reservationService
      .findMy()
      .then(setItems)
      .catch((requestError: unknown) =>
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการจองได้"),
        ),
      )
      .finally(() => setIsLoading(false));
  }, []);

  const cancel = async () => {
    if (action?.type !== "cancel") return;
    setIsActing(true);
    try {
      const updated = await reservationService.cancel(action.item.id);
      setItems((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setAction(null);
      toast.success("ยกเลิกรายการจองแล้ว");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถยกเลิกรายการจองได้"),
      );
    } finally {
      setIsActing(false);
    }
  };

  const confirm = async () => {
    if (action?.type !== "confirm") return;
    setIsActing(true);
    try {
      const result = await reservationService.confirmBorrow(action.item.id);
      setItems((current) =>
        current.map((item) =>
          item.id === result.reservation.id ? result.reservation : item,
        ),
      );
      setAction(null);
      toast.success("สร้างคำขอยืมแล้ว กรุณารอแอดมินอนุมัติ");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถยืนยันการยืมได้"),
      );
    } finally {
      setIsActing(false);
    }
  };

  if (isLoading) {
    return <p className="mt-6 text-sm text-slate-500">กำลังโหลดข้อมูล...</p>;
  }
  if (error) {
    return (
      <p className="mt-6 rounded-xl bg-red-50 p-5 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (items.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <CalendarClock className="mx-auto text-slate-400" size={40} />
        <h2 className="mt-3 font-semibold text-slate-900">
          ยังไม่มีรายการจอง
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          เมื่อหนังสือถูกยืมหมด คุณสามารถกดจองเพื่อเข้าคิวได้
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="mt-6 grid gap-4">
        {items.map((item) => {
          const coverUrl = getMediaUrl(item.book.coverImage);
          return (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div
                className="flex h-28 w-full shrink-0 items-center justify-center rounded-xl bg-blue-50 bg-cover bg-center text-blue-600 sm:w-20"
                style={
                  coverUrl
                    ? { backgroundImage: `url("${coverUrl}")` }
                    : undefined
                }
              >
                {!coverUrl ? <BookOpen size={28} /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-950">
                    {item.book.title}
                  </h2>
                  <ReservationStatusBadge status={item.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {item.book.author} · จองเมื่อ {formatThaiDate(item.reservedAt)}
                </p>
                {item.status === "WAITING" && item.queuePosition ? (
                  <p className="mt-2 text-sm font-medium text-amber-700">
                    ลำดับคิวของคุณ: {item.queuePosition}
                  </p>
                ) : null}
                {item.status === "READY" && item.expiresAt ? (
                  <p className="mt-2 text-sm font-medium text-emerald-700">
                    กรุณายืนยันภายใน {formatThaiDate(item.expiresAt)}
                  </p>
                ) : null}
                {item.cancelledReason ? (
                  <p className="mt-2 text-xs text-slate-500">
                    เหตุผล: {item.cancelledReason}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 gap-2">
                {item.status === "READY" ? (
                  <button
                    type="button"
                    onClick={() => setAction({ type: "confirm", item })}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check size={15} />
                    ยืนยันยืม
                  </button>
                ) : null}
                {["WAITING", "READY"].includes(item.status) ? (
                  <button
                    type="button"
                    onClick={() => setAction({ type: "cancel", item })}
                    className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <X size={15} />
                    ยกเลิก
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={action !== null}
        title={
          action?.type === "confirm"
            ? "ยืนยันสร้างคำขอยืม"
            : "ยืนยันยกเลิกรายการจอง"
        }
        description={
          action
            ? action.type === "confirm"
              ? `ยืนยันยืม “${action.item.book.title}” ใช่หรือไม่? ระบบจะสร้างคำขอให้แอดมินอนุมัติ`
              : `ต้องการออกจากคิวจอง “${action.item.book.title}” ใช่หรือไม่?`
            : ""
        }
        confirmLabel={action?.type === "confirm" ? "ยืนยันยืม" : "ยกเลิกการจอง"}
        isLoading={isActing}
        onClose={() => setAction(null)}
        onConfirm={() =>
          action?.type === "confirm" ? void confirm() : void cancel()
        }
      />
    </>
  );
}
