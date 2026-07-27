"use client";

import { Ban, BookOpen, Search, TimerOff } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatThaiDate } from "@/components/borrows/my-borrow-list";
import { ReservationStatusBadge } from "@/components/reservations/reservation-status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { RESERVATION_READY_HOURS } from "@/lib/library-policy";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { reservationService } from "@/services/reservation.service";
import type {
  Reservation,
  ReservationStatus,
} from "@/types/reservation";

const filterOptions: { value: "" | ReservationStatus; label: string }[] = [
  { value: "", label: "ทุกสถานะ" },
  { value: "WAITING", label: "รอคิว" },
  { value: "READY", label: "พร้อมยืม" },
  { value: "COMPLETED", label: "ยืนยันแล้ว" },
  { value: "CANCELLED", label: "ยกเลิก" },
  { value: "EXPIRED", label: "หมดอายุ" },
];

type Action = {
  item: Reservation;
  status: "CANCELLED" | "EXPIRED";
} | null;

export function AdminReservationList() {
  const [items, setItems] = useState<Reservation[]>([]);
  const [status, setStatus] = useState<"" | ReservationStatus>("WAITING");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<Action>(null);
  const [isActing, setIsActing] = useState(false);

  useEffect(() => {
    let active = true;
    const loadReservations = () => {
      reservationService
        .findAll({
          status: status || undefined,
          search: search || undefined,
          page,
          limit: 10,
        })
        .then((response) => {
          if (!active) return;
          setItems(response.data);
          setTotal(response.meta.total);
          setTotalPages(response.meta.totalPages);
          setError("");
        })
        .catch((requestError: unknown) => {
          if (active) {
            setError(
              getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการจองได้"),
            );
          }
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    };

    loadReservations();
    const intervalId = window.setInterval(loadReservations, 15_000);
    window.addEventListener("focus", loadReservations);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", loadReservations);
    };
  }, [page, search, status]);

  const updateStatus = async () => {
    if (!action) return;
    setIsActing(true);
    try {
      const updated = await reservationService.updateStatus(
        action.item.id,
        action.status,
      );
      setItems((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setAction(null);
      toast.success(
        action.status === "EXPIRED"
          ? "กำหนดรายการเป็นหมดอายุแล้ว"
          : "ยกเลิกรายการจองแล้ว",
      );
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถเปลี่ยนสถานะรายการจองได้"),
      );
    } finally {
      setIsActing(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">
          จัดการรายการจอง
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          ตรวจสอบลำดับคิว รายการพร้อมยืม และสถานะการจองของสมาชิก
        </p>
      </div>
      <p className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-blue-800">
        เมื่อหนังสือพร้อม ผู้จองมีเวลายืนยันสิทธิ์ภายใน{" "}
        {RESERVATION_READY_HOURS} ชั่วโมง หากหมดเวลา
        ระบบจะเลื่อนคิวถัดไปอัตโนมัติ
      </p>

      <div
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_180px]"
      >
        <label className="relative">
          <span className="sr-only">ค้นหารายการจอง</span>
          <Search
            className="absolute left-3 top-3 text-slate-400"
            size={18}
          />
          <input
            value={searchInput}
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setSearchInput(event.target.value);
            }}
            placeholder="ค้นหาหนังสือ ISBN ชื่อ หรือ username"
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </label>
        <select
          value={status}
          onChange={(event) => {
            setIsLoading(true);
            setPage(1);
            setStatus(event.target.value as "" | ReservationStatus);
          }}
          className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm"
        >
          {filterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-950">
            ทั้งหมด {total} รายการ
          </h2>
        </div>
        {isLoading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            กำลังโหลดข้อมูล...
          </p>
        ) : error ? (
          <p className="p-10 text-center text-sm text-red-600">{error}</p>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            ไม่พบรายการจอง
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-20 px-5 py-3 text-center font-medium">
                    ลำดับ
                  </th>
                  <th className="w-24 px-4 py-3 font-medium">ปก</th>
                  <th className="px-5 py-3 font-medium">สมาชิก</th>
                  <th className="px-5 py-3 font-medium">หนังสือ</th>
                  <th className="px-5 py-3 font-medium">คิว/วันที่</th>
                  <th className="px-5 py-3 text-center font-medium">สถานะ</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 text-center font-medium text-slate-500">
                      {(page - 1) * 10 + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <ReservationBookCover item={item} />
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-950">
                        {item.user.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.user.username}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">
                        {item.book.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        ISBN {item.book.isbn}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      <p>จอง: {formatThaiDate(item.reservedAt)}</p>
                      {item.queuePosition ? (
                        <p className="mt-1 font-medium text-amber-700">
                          ลำดับคิว {item.queuePosition}
                        </p>
                      ) : null}
                      {item.expiresAt && item.status === "READY" ? (
                        <p className="mt-1">
                          หมดเวลา: {formatThaiDate(item.expiresAt)}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <ReservationStatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {["WAITING", "READY"].includes(item.status) ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setAction({ item, status: "EXPIRED" })
                              }
                              className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-500"
                            >
                              <TimerOff size={15} />
                              หมดอายุ
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setAction({ item, status: "CANCELLED" })
                              }
                              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              <Ban size={15} />
                              ยกเลิก
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">
                            ไม่มีรายการดำเนินการ
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={(nextPage) => {
          setIsLoading(true);
          setPage(nextPage);
        }}
      />

      <ConfirmDialog
        open={action !== null}
        title={
          action?.status === "EXPIRED"
            ? "กำหนดให้รายการหมดอายุ"
            : "ยกเลิกรายการจอง"
        }
        description={
          action
            ? `ดำเนินการกับรายการจอง “${action.item.book.title}” ของ ${action.item.user.name} ใช่หรือไม่? หากเป็นรายการพร้อมยืม ระบบจะเลื่อนคิวถัดไปอัตโนมัติ`
            : ""
        }
        confirmLabel="ยืนยัน"
        isLoading={isActing}
        onClose={() => setAction(null)}
        onConfirm={() => void updateStatus()}
      />
    </>
  );
}

function ReservationBookCover({ item }: { item: Reservation }) {
  const coverUrl = getMediaUrl(item.book.coverImage);

  if (!coverUrl) {
    return (
      <span className="flex h-16 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
        <BookOpen aria-hidden="true" size={20} />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={`ปกหนังสือ ${item.book.title}`}
      className="block h-16 w-12 rounded-lg bg-slate-100 bg-cover bg-center shadow-sm"
      style={{ backgroundImage: `url("${coverUrl}")` }}
    />
  );
}
