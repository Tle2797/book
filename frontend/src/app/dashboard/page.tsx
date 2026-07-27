"use client";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookCheck,
  BookOpen,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Clock3,
  History,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getMediaUrl } from "@/lib/media-url";
import {
  BORROW_DAYS,
  RESERVATION_READY_HOURS,
} from "@/lib/library-policy";
import { authService } from "@/services/auth.service";
import { bookService } from "@/services/book.service";
import { borrowService } from "@/services/borrow.service";
import { reservationService } from "@/services/reservation.service";
import type { AuthUser } from "@/types/auth";
import type { BorrowTransaction } from "@/types/borrow";
import type { Reservation } from "@/types/reservation";

interface DashboardData {
  user: AuthUser;
  borrows: BorrowTransaction[];
  reservations: Reservation[];
  availableBooks: number;
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}

function DashboardContent() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      authService.me(),
      borrowService.findMyActive(),
      reservationService.findMy(),
      bookService.findAll({
        availableOnly: true,
        sort: "newest",
        page: 1,
        limit: 1,
      }),
    ])
      .then(([user, borrows, reservations, books]) => {
        if (!active) return;
        setData({
          user,
          borrows,
          reservations,
          availableBooks: books.meta.total,
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const user = data?.user;
  const borrows = data?.borrows ?? [];
  const reservations = data?.reservations ?? [];
  const pendingBorrows = borrows.filter(
    (item) => item.status === "PENDING",
  ).length;
  const activeBorrows = borrows.filter((item) =>
    ["BORROWED", "OVERDUE"].includes(item.status),
  );
  const overdueBorrows = activeBorrows.filter(
    (item) => item.status === "OVERDUE",
  ).length;
  const activeReservations = reservations.filter((item) =>
    ["WAITING", "READY"].includes(item.status),
  );
  const readyReservations = activeReservations.filter(
    (item) => item.status === "READY",
  ).length;
  const firstName = user?.name.trim().split(/\s+/)[0] || "สมาชิก";

  return (
    <>
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0b2450] via-blue-700 to-blue-500 px-6 py-8 text-white shadow-[0_18px_50px_rgba(30,64,175,0.22)] sm:px-9 sm:py-10 lg:px-12">
        <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-cyan-300/10 blur-2xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_280px]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-50 backdrop-blur">
              <BookOpen aria-hidden="true" size={14} />
              ระบบยืม–คืนหนังสือออนไลน์
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
              สวัสดี {firstName}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-blue-50 sm:text-base">
              ค้นหาหนังสือ ติดตามคำขอยืม และตรวจสอบรายการจองของคุณได้จากหน้าหลักนี้
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/books"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                ค้นหาหนังสือ
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link
                href="/my-borrows"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                ดูการยืมของฉัน
              </Link>
            </div>
          </div>
          <div className="hidden justify-self-end lg:block">
            <div className="flex h-52 w-52 rotate-3 items-center justify-center rounded-[40px] border border-white/20 bg-white/10 shadow-2xl backdrop-blur-sm">
              <BookOpen
                aria-hidden="true"
                className="text-white/90"
                strokeWidth={1.25}
                size={104}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="คำขอรออนุมัติ"
          value={pendingBorrows}
          icon={Clock3}
          tone="amber"
          href="/my-borrows"
        />
        <StatCard
          label="หนังสือที่กำลังยืม"
          value={activeBorrows.length}
          icon={BookCheck}
          tone={overdueBorrows > 0 ? "red" : "blue"}
          hint={overdueBorrows > 0 ? `เกินกำหนด ${overdueBorrows} รายการ` : undefined}
          href="/my-borrows"
        />
        <StatCard
          label="รายการจองที่ใช้งาน"
          value={activeReservations.length}
          icon={Bookmark}
          tone="violet"
          hint={readyReservations > 0 ? `พร้อมยืม ${readyReservations} รายการ` : undefined}
          href="/my-reservations"
        />
        <StatCard
          label="หนังสือพร้อมให้ยืม"
          value={data?.availableBooks ?? 0}
          icon={BookOpen}
          tone="emerald"
          href="/books"
        />
      </section>

      <section className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.7fr)]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-bold text-slate-950">รายการที่ต้องติดตาม</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                สถานะการยืมและกำหนดคืนล่าสุดของคุณ
              </p>
            </div>
            <Link
              href="/my-borrows"
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              ดูทั้งหมด
            </Link>
          </div>
          {activeBorrows.length === 0 ? (
            <EmptyActivity />
          ) : (
            <div className="divide-y divide-slate-100">
              {activeBorrows.slice(0, 4).map((borrow) => (
                <BorrowRow key={borrow.id} borrow={borrow} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-bold text-slate-950">ทางลัดใช้งาน</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <QuickAction
                href="/books"
                label="ค้นหาหนังสือ"
                icon={Search}
                color="blue"
              />
              <QuickAction
                href="/my-borrows"
                label="การยืมของฉัน"
                icon={BookCheck}
                color="emerald"
              />
              <QuickAction
                href="/my-reservations"
                label="การจองของฉัน"
                icon={Bookmark}
                color="violet"
              />
              <QuickAction
                href="/borrow-history"
                label="ประวัติยืม–คืน"
                icon={History}
                color="slate"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5 sm:p-6">
            <div className="flex gap-3">
              <CalendarClock
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-blue-700"
                size={21}
              />
              <div>
                <h2 className="font-bold text-blue-950">ข้อกำหนดการใช้งาน</h2>
                <p className="mt-2 text-sm leading-6 text-blue-800">
                  ยืมหนังสือได้ครั้งละ {BORROW_DAYS} วัน และเมื่อหนังสือที่จองพร้อม
                  ต้องยืนยันภายใน {RESERVATION_READY_HOURS} ชั่วโมง
                </p>
              </div>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  hint,
  href,
}: {
  label: string;
  value: number;
  icon: typeof BookOpen;
  tone: "blue" | "amber" | "red" | "violet" | "emerald";
  hint?: string;
  href: string;
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    violet: "bg-violet-50 text-violet-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            {value.toLocaleString("th-TH")}
          </p>
          {hint ? (
            <p className="mt-1 text-xs font-medium text-red-600">{hint}</p>
          ) : (
            <p className="mt-1 text-xs text-slate-400">ดูรายละเอียด</p>
          )}
        </div>
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${tones[tone]}`}
        >
          <Icon aria-hidden="true" size={23} />
        </span>
      </div>
    </Link>
  );
}

function BorrowRow({ borrow }: { borrow: BorrowTransaction }) {
  const cover = getMediaUrl(borrow.book.coverImage);
  const overdue = borrow.status === "OVERDUE";
  return (
    <article className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 sm:px-6">
      {cover ? (
        <span
          role="img"
          aria-label={`ปกหนังสือ ${borrow.book.title}`}
          className="h-16 w-12 shrink-0 rounded-lg bg-slate-100 bg-cover bg-center shadow-sm"
          style={{ backgroundImage: `url("${cover}")` }}
        />
      ) : (
        <span className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
          <BookOpen aria-hidden="true" size={20} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-semibold text-slate-950">
          {borrow.book.title}
        </h3>
        <p className="mt-1 truncate text-xs text-slate-500">
          {borrow.book.author}
        </p>
        <p
          className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${
            overdue ? "text-red-600" : "text-slate-600"
          }`}
        >
          {overdue ? (
            <AlertTriangle aria-hidden="true" size={13} />
          ) : (
            <CalendarClock aria-hidden="true" size={13} />
          )}
          {borrow.dueDate
            ? `กำหนดคืน ${formatDate(borrow.dueDate)}`
            : "รอเจ้าหน้าที่กำหนดวันคืน"}
        </p>
      </div>
      <span
        className={`rounded-full px-3 py-1 text-xs font-semibold ${
          overdue ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"
        }`}
      >
        {overdue ? "เกินกำหนด" : "กำลังยืม"}
      </span>
    </article>
  );
}

function QuickAction({
  href,
  label,
  icon: Icon,
  color,
}: {
  href: string;
  label: string;
  icon: typeof BookOpen;
  color: "blue" | "emerald" | "violet" | "slate";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <Link
      href={href}
      className="group rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${colors[color]}`}
        >
          <Icon aria-hidden="true" size={18} />
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="text-slate-300 transition group-hover:text-blue-600"
          size={16}
        />
      </div>
      <p className="mt-3 text-xs font-semibold text-slate-800">{label}</p>
    </Link>
  );
}

function EmptyActivity() {
  return (
    <div className="px-6 py-10 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 aria-hidden="true" size={24} />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-slate-900">
        ไม่มีรายการที่ต้องติดตาม
      </h3>
      <p className="mt-1 text-xs text-slate-500">
        เมื่อมีหนังสือที่กำลังยืม รายการจะแสดงที่นี่
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-7">
      <div className="h-72 animate-pulse rounded-[28px] bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl bg-slate-200"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
