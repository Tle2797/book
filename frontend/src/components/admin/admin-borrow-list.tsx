"use client";

import {
  BookOpen,
  Check,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BorrowStatusBadge } from "@/components/borrows/borrow-status-badge";
import { formatThaiDate } from "@/components/borrows/my-borrow-list";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { BORROW_DAYS } from "@/lib/library-policy";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { borrowService } from "@/services/borrow.service";
import type {
  BorrowStatus,
  BorrowTransaction,
  ReturnBorrowPayload,
} from "@/types/borrow";

interface AdminBorrowListProps {
  status: BorrowStatus;
  title: string;
  description: string;
  showCover?: boolean;
}

type SelectedAction =
  | { type: "approve"; item: BorrowTransaction }
  | { type: "reject"; item: BorrowTransaction }
  | { type: "return"; item: BorrowTransaction }
  | null;

export function AdminBorrowList({
  status,
  title,
  description,
  showCover = true,
}: AdminBorrowListProps) {
  const [items, setItems] = useState<BorrowTransaction[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<SelectedAction>(null);
  const [isActing, setIsActing] = useState(false);
  const [reason, setReason] = useState("");
  const [returnData, setReturnData] = useState<ReturnBorrowPayload>({
    remark: "",
    isDamaged: false,
    isLost: false,
  });

  useEffect(() => {
    let active = true;

    borrowService
      .findAll({
        status,
        search: search || undefined,
        page,
        limit: 10,
      })
      .then((response) => {
        if (active) {
          setItems(response.data);
          setTotal(response.meta.total);
          setTotalPages(response.meta.totalPages);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการยืมได้"),
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, search, status]);

  const removeProcessedItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
    setTotal((current) => Math.max(0, current - 1));
    window.dispatchEvent(new Event("borrow-counts-changed"));
  };

  const approve = async () => {
    if (action?.type !== "approve") {
      return;
    }
    setIsActing(true);
    try {
      await borrowService.approve(action.item.id);
      removeProcessedItem(action.item.id);
      setAction(null);
      toast.success("อนุมัติคำขอยืมเรียบร้อยแล้ว");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถอนุมัติคำขอยืมได้"),
      );
    } finally {
      setIsActing(false);
    }
  };

  const reject = async () => {
    if (action?.type !== "reject") {
      return;
    }
    if (reason.trim().length < 3) {
      toast.error("กรุณาระบุเหตุผลอย่างน้อย 3 ตัวอักษร");
      return;
    }
    setIsActing(true);
    try {
      await borrowService.reject(action.item.id, reason.trim());
      removeProcessedItem(action.item.id);
      setAction(null);
      setReason("");
      toast.success("ปฏิเสธคำขอยืมเรียบร้อยแล้ว");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถปฏิเสธคำขอยืมได้"),
      );
    } finally {
      setIsActing(false);
    }
  };

  const returnBook = async () => {
    if (action?.type !== "return") {
      return;
    }
    setIsActing(true);
    try {
      await borrowService.returnBook(action.item.id, {
        ...returnData,
        remark: returnData.remark?.trim() || undefined,
      });
      removeProcessedItem(action.item.id);
      setAction(null);
      setReturnData({ remark: "", isDamaged: false, isLost: false });
      toast.success("บันทึกรับคืนหนังสือเรียบร้อยแล้ว");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถรับคืนหนังสือได้"),
      );
    } finally {
      setIsActing(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      <p className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-blue-800">
        ระยะเวลายืมมาตรฐาน {BORROW_DAYS} วัน
        ระบบจะคำนวณวันกำหนดคืนจากวันที่แอดมินอนุมัติ
      </p>

      <div
        className="mt-6 flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <label className="relative flex-1">
          <span className="sr-only">ค้นหารายการยืม</span>
          <Search
            aria-hidden="true"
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
            placeholder="ค้นหาหนังสือ ISBN ชื่อสมาชิก หรือ username"
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          />
        </label>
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
            ไม่มีรายการในสถานะนี้
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table
              className={`w-full text-left text-sm ${
                showCover ? "min-w-[1150px]" : "min-w-[1050px]"
              }`}
            >
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-20 px-5 py-3 text-center font-medium">
                    ลำดับ
                  </th>
                  {showCover ? (
                    <th className="w-24 px-4 py-3 font-medium">ปก</th>
                  ) : null}
                  <th className="px-5 py-3 font-medium">สมาชิก</th>
                  <th className="px-5 py-3 font-medium">หนังสือ</th>
                  <th className="px-5 py-3 font-medium">วันที่</th>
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
                    {showCover ? (
                      <td className="px-4 py-3">
                        <BorrowBookCover item={item} />
                      </td>
                    ) : null}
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
                      <p>ขอ: {formatThaiDate(item.requestedAt)}</p>
                      {item.dueDate ? (
                        <p className="mt-1">
                          กำหนดคืน: {formatThaiDate(item.dueDate)}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <BorrowStatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {item.status === "PENDING" ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setAction({ type: "approve", item })
                              }
                              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check size={15} />
                              อนุมัติ
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setAction({ type: "reject", item })
                              }
                              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              <X size={15} />
                              ปฏิเสธ
                            </button>
                          </>
                        ) : null}
                        {["BORROWED", "OVERDUE"].includes(item.status) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setAction({ type: "return", item })
                            }
                            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <RotateCcw size={15} />
                            รับคืน
                          </button>
                        ) : null}
                        {["RETURNED", "REJECTED"].includes(item.status) ? (
                          <span className="text-xs text-slate-400">
                            ไม่มีรายการดำเนินการ
                          </span>
                        ) : null}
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
        open={action?.type === "approve"}
        title="ยืนยันการอนุมัติคำขอยืม"
        description={
          action?.type === "approve"
            ? `อนุมัติให้ ${action.item.user.name} ยืม “${action.item.book.title}” เป็นเวลา ${BORROW_DAYS} วันใช่หรือไม่? จำนวนหนังสือว่างจะลดลง 1 เล่ม`
            : ""
        }
        confirmLabel="อนุมัติ"
        isLoading={isActing}
        onClose={() => setAction(null)}
        onConfirm={() => void approve()}
      />

      {action?.type === "reject" ? (
        <ActionDialog
          title="ปฏิเสธคำขอยืม"
          isLoading={isActing}
          onClose={() => {
            setAction(null);
            setReason("");
          }}
          onConfirm={() => void reject()}
          confirmLabel="ยืนยันการปฏิเสธ"
          danger
        >
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              เหตุผล
            </span>
            <textarea
              rows={4}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
              placeholder="ระบุเหตุผลอย่างน้อย 3 ตัวอักษร"
            />
          </label>
        </ActionDialog>
      ) : null}

      {action?.type === "return" ? (
        <ActionDialog
          title="บันทึกรับคืนหนังสือ"
          isLoading={isActing}
          onClose={() => {
            setAction(null);
            setReturnData({ remark: "", isDamaged: false, isLost: false });
          }}
          onConfirm={() => void returnBook()}
          confirmLabel="ยืนยันรับคืน"
        >
          <p className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
            {action.item.user.name} · {action.item.book.title}
          </p>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              หมายเหตุ
            </span>
            <textarea
              rows={3}
              value={returnData.remark}
              onChange={(event) =>
                setReturnData((current) => ({
                  ...current,
                  remark: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
          </label>
          <div className="mt-4 flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={returnData.isDamaged}
                onChange={(event) =>
                  setReturnData((current) => ({
                    ...current,
                    isDamaged: event.target.checked,
                  }))
                }
              />
              หนังสือชำรุด
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={returnData.isLost}
                onChange={(event) =>
                  setReturnData((current) => ({
                    ...current,
                    isLost: event.target.checked,
                  }))
                }
              />
              หนังสือสูญหาย
            </label>
          </div>
        </ActionDialog>
      ) : null}
    </>
  );
}

function BorrowBookCover({ item }: { item: BorrowTransaction }) {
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

interface ActionDialogProps {
  title: string;
  confirmLabel: string;
  isLoading: boolean;
  danger?: boolean;
  children: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}

function ActionDialog({
  title,
  confirmLabel,
  isLoading,
  danger = false,
  children,
  onClose,
  onConfirm,
}: ActionDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
            {danger ? (
              <ShieldAlert className="text-red-600" size={20} />
            ) : null}
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="ปิด"
          >
            <X size={19} />
          </button>
        </div>
        <div className="mt-5">{children}</div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              danger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isLoading ? "กำลังดำเนินการ..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
