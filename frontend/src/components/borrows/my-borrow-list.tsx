"use client";

import { BookOpen, CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { BorrowStatusBadge } from "@/components/borrows/borrow-status-badge";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { borrowService } from "@/services/borrow.service";
import type { BorrowTransaction } from "@/types/borrow";

interface MyBorrowListProps {
  mode: "active" | "history";
}

export function MyBorrowList({ mode }: MyBorrowListProps) {
  const [items, setItems] = useState<BorrowTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const request =
      mode === "active"
        ? borrowService.findMyActive()
        : borrowService.findMyHistory();

    request
      .then(setItems)
      .catch((requestError: unknown) => {
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดรายการยืมได้"),
        );
      })
      .finally(() => setIsLoading(false));
  }, [mode]);

  if (isLoading) {
    return (
      <div className="mt-6 grid gap-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl bg-slate-200"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <BookOpen className="mx-auto text-slate-400" size={40} />
        <h2 className="mt-3 font-semibold text-slate-900">
          {mode === "active"
            ? "ยังไม่มีคำขอหรือหนังสือที่กำลังยืม"
            : "ยังไม่มีประวัติการยืม–คืน"}
        </h2>
      </div>
    );
  }

  return (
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
                coverUrl ? { backgroundImage: `url("${coverUrl}")` } : undefined
              }
            >
              {!coverUrl ? <BookOpen aria-hidden="true" size={28} /> : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-slate-950">
                  {item.book.title}
                </h2>
                <BorrowStatusBadge status={item.status} />
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {item.book.author} · ISBN {item.book.isbn}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={14} />
                  ขอเมื่อ {formatThaiDate(item.requestedAt)}
                </span>
                {item.dueDate ? (
                  <span>กำหนดคืน {formatThaiDate(item.dueDate)}</span>
                ) : null}
                {item.returnDate ? (
                  <span>คืนเมื่อ {formatThaiDate(item.returnDate)}</span>
                ) : null}
              </div>
              {item.remark ? (
                <p className="mt-2 text-xs text-slate-500">
                  หมายเหตุ: {item.remark}
                </p>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function formatThaiDate(value: string): string {
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
