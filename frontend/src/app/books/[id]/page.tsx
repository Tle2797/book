"use client";

import {
  ArrowLeft,
  BookOpen,
  Building2,
  Hash,
  LibraryBig,
  CalendarClock,
  Send,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getApiErrorMessage } from "@/lib/api";
import {
  BORROW_DAYS,
  RESERVATION_READY_HOURS,
} from "@/lib/library-policy";
import { getMediaUrl } from "@/lib/media-url";
import { bookService } from "@/services/book.service";
import { authService } from "@/services/auth.service";
import { borrowService } from "@/services/borrow.service";
import { reservationService } from "@/services/reservation.service";
import { toast } from "sonner";
import type { AuthUser } from "@/types/auth";
import type { Book } from "@/types/book";

export default function BookDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bookId = Number(params.id);
  const isValidBookId = Number.isInteger(bookId) && bookId > 0;
  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [showBorrowDialog, setShowBorrowDialog] = useState(false);
  const [isBorrowing, setIsBorrowing] = useState(false);
  const [showReservationDialog, setShowReservationDialog] = useState(false);
  const [isReserving, setIsReserving] = useState(false);

  useEffect(() => {
    if (!isValidBookId) {
      return;
    }

    bookService
      .findOne(bookId)
      .then(setBook)
      .catch((requestError: unknown) => {
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดรายละเอียดหนังสือได้"),
        );
      })
      .finally(() => setIsLoading(false));
  }, [bookId, isValidBookId]);

  useEffect(() => {
    authService.me().then(setCurrentUser).catch(() => undefined);
  }, []);

  const requestBorrow = async () => {
    if (!book) {
      return;
    }
    setIsBorrowing(true);
    try {
      await borrowService.create(book.id);
      toast.success("ส่งคำขอยืมเรียบร้อยแล้ว");
      router.push("/my-borrows");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถส่งคำขอยืมได้"),
      );
      setShowBorrowDialog(false);
    } finally {
      setIsBorrowing(false);
    }
  };

  const reserveBook = async () => {
    if (!book) {
      return;
    }
    setIsReserving(true);
    try {
      await reservationService.create(book.id);
      toast.success("จองหนังสือเรียบร้อยแล้ว");
      router.push("/my-reservations");
    } catch (requestError: unknown) {
      toast.error(
        getApiErrorMessage(requestError, "ไม่สามารถจองหนังสือได้"),
      );
      setShowReservationDialog(false);
    } finally {
      setIsReserving(false);
    }
  };

  return (
    <AppShell>
      <Link
        href="/books"
        className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
      >
        <ArrowLeft aria-hidden="true" size={17} />
        กลับไปรายการหนังสือ
      </Link>

      {!isValidBookId ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          รหัสหนังสือไม่ถูกต้อง
        </div>
      ) : isLoading ? (
        <div className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-200" />
      ) : error || !book ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          {error || "ไม่พบหนังสือ"}
        </div>
      ) : (
        <article className="mt-6 grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[300px_1fr]">
          <div
            className="flex min-h-96 items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 bg-cover bg-center text-blue-600"
            style={
              getMediaUrl(book.coverImage)
                ? {
                    backgroundImage: `url("${getMediaUrl(book.coverImage)}")`,
                  }
                : undefined
            }
            role={book.coverImage ? "img" : undefined}
            aria-label={book.coverImage ? `รูปปก ${book.title}` : undefined}
          >
            {!book.coverImage ? (
              <BookOpen aria-hidden="true" size={90} strokeWidth={1.25} />
            ) : null}
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {book.category.name}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  book.availableQuantity > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {book.availableQuantity > 0
                  ? `ว่าง ${book.availableQuantity} เล่ม`
                  : "ถูกยืมหมด"}
              </span>
              {book.activeReservationCount > 0 ? (
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  มีผู้จอง {book.activeReservationCount} คน
                </span>
              ) : null}
            </div>
            <h1 className="mt-4 text-3xl font-bold text-slate-950">
              {book.title}
            </h1>
            <p className="mt-3 leading-7 text-slate-600">
              {book.description || "ยังไม่มีรายละเอียดสำหรับหนังสือเล่มนี้"}
            </p>

            <dl className="mt-7 grid gap-4 sm:grid-cols-2">
              <Detail icon={UserRound} label="ผู้แต่ง" value={book.author} />
              <Detail icon={Hash} label="ISBN" value={book.isbn} />
              <Detail
                icon={Building2}
                label="สำนักพิมพ์"
                value={book.publisher || "-"}
              />
              <Detail
                icon={LibraryBig}
                label="จำนวนหนังสือ"
                value={`${book.availableQuantity} ว่าง จากทั้งหมด ${book.totalQuantity} เล่ม`}
              />
            </dl>

            {book.activeReservationCount > 0 ? (
              <p className="mt-6 rounded-xl border border-violet-100 bg-violet-50 p-4 text-sm text-violet-800">
                หนังสือเล่มนี้มีผู้จองอยู่ {book.activeReservationCount} คน
                ระบบจะจัดสิทธิ์ให้ตามลำดับคิว และให้ผู้จองยืนยันภายใน{" "}
                {RESERVATION_READY_HOURS} ชั่วโมงเมื่อหนังสือพร้อม
              </p>
            ) : null}

            {currentUser?.role === "USER" ? (
              <div className="mt-8">
                <p className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-blue-800">
                  ยืมได้ {BORROW_DAYS} วัน
                  นับจากวันที่แอดมินอนุมัติคำขอยืม
                </p>
                {book.availableQuantity > 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowBorrowDialog(true)}
                    className="mt-3 flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <Send aria-hidden="true" size={17} />
                    ส่งคำขอยืม
                  </button>
                ) : (
                  <>
                  <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                    หนังสือถูกยืมหมด คุณสามารถจองเพื่อเข้าคิวได้
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowReservationDialog(true)}
                    className="mt-3 flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 text-sm font-semibold text-white hover:bg-amber-600"
                  >
                    <CalendarClock aria-hidden="true" size={17} />
                    จองหนังสือ
                  </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </article>
      )}

      <ConfirmDialog
        open={showBorrowDialog}
        title="ยืนยันการส่งคำขอยืม"
        description={
          book
            ? `ต้องการส่งคำขอยืม “${book.title}” ใช่หรือไม่? เมื่อแอดมินอนุมัติ คุณจะยืมได้ ${BORROW_DAYS} วัน`
            : ""
        }
        confirmLabel="ส่งคำขอยืม"
        isLoading={isBorrowing}
        onClose={() => setShowBorrowDialog(false)}
        onConfirm={() => void requestBorrow()}
      />
      <ConfirmDialog
        open={showReservationDialog}
        title="ยืนยันการจองหนังสือ"
        description={
          book
            ? `ต้องการจอง “${book.title}” เพื่อเข้าคิวใช่หรือไม่? เมื่อหนังสือพร้อม ระบบจะแจ้งให้ยืนยันภายใน ${RESERVATION_READY_HOURS} ชั่วโมง และเมื่อแอดมินอนุมัติจะยืมได้ ${BORROW_DAYS} วัน`
            : ""
        }
        confirmLabel="จองหนังสือ"
        isLoading={isReserving}
        onClose={() => setShowReservationDialog(false)}
        onConfirm={() => void reserveBook()}
      />
    </AppShell>
  );
}

interface DetailProps {
  icon: typeof UserRound;
  label: string;
  value: string;
}

function Detail({ icon: Icon, label, value }: DetailProps) {
  return (
    <div className="flex gap-3 rounded-xl border border-slate-200 p-4">
      <Icon aria-hidden="true" className="mt-0.5 text-slate-400" size={18} />
      <div>
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
      </div>
    </div>
  );
}
