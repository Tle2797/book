"use client";

import {
  AlarmClock,
  BookCheck,
  BookOpen,
  ClipboardCheck,
  Copy,
  Layers3,
  TrendingUp,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getApiErrorMessage } from "@/lib/api";
import { dashboardService } from "@/services/dashboard.service";
import type { AdminDashboard } from "@/types/dashboard";

interface DashboardCard {
  label: string;
  value: number;
  icon: LucideIcon;
  iconClass: string;
}

const statusMeta = {
  PENDING: { label: "รออนุมัติ", color: "#eab128" },
  BORROWED: { label: "กำลังยืม", color: "#2e87d4" },
  RETURNED: { label: "คืนแล้ว", color: "#22a451" },
  REJECTED: { label: "ปฏิเสธ", color: "#94a3b8" },
  OVERDUE: { label: "เกินกำหนด", color: "#ef4444" },
} as const;

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardService
      .getAdmin()
      .then(setData)
      .catch((requestError: unknown) =>
        setError(
          getApiErrorMessage(
            requestError,
            "ไม่สามารถโหลดข้อมูล Dashboard ได้",
          ),
        ),
      );
  }, []);

  const cards: DashboardCard[] = data
    ? [
        {
          label: "สมาชิกทั้งหมด",
          value: data.totalUsers,
          icon: Users,
          iconClass: "bg-slate-100 text-[#073d91]",
        },
        {
          label: "หนังสือ (รายการ)",
          value: data.totalBooks,
          icon: BookOpen,
          iconClass: "bg-blue-50 text-blue-500",
        },
        {
          label: "จำนวนสำเนาทั้งหมด",
          value: data.totalCopies,
          icon: Copy,
          iconClass: "bg-blue-50 text-blue-500",
        },
        {
          label: "หนังสือว่าง",
          value: data.availableCopies,
          icon: BookCheck,
          iconClass: "bg-emerald-50 text-emerald-600",
        },
        {
          label: "คำขอรออนุมัติ",
          value: data.pendingBorrows,
          icon: ClipboardCheck,
          iconClass: "bg-amber-50 text-amber-500",
        },
        {
          label: "กำลังยืม",
          value: data.activeBorrows,
          icon: TrendingUp,
          iconClass: "bg-blue-50 text-blue-500",
        },
        {
          label: "เกินกำหนด",
          value: data.overdueBorrows,
          icon: AlarmClock,
          iconClass: "bg-red-50 text-red-500",
        },
        {
          label: "รายการจองรอ",
          value: data.pendingReservations,
          icon: Layers3,
          iconClass: "bg-amber-50 text-amber-500",
        },
      ]
    : [];

  return (
    <AppShell requireAdmin>
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-[#061a3a] sm:text-4xl">
          Dashboard
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
          ภาพรวมระบบยืม–คืนหนังสือ
        </p>
      </header>

      {error ? (
        <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section
            aria-label="สรุปข้อมูลระบบ"
            className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {cards.map(({ label, value, icon: Icon, iconClass }) => (
              <article
                key={label}
                className="flex min-h-32 items-start justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_5px_rgba(15,23,42,0.08)]"
              >
                <div>
                  <p className="text-[15px] text-slate-600">{label}</p>
                  <p className="mt-2 text-4xl font-bold leading-none text-[#061a3a]">
                    {value.toLocaleString("th-TH")}
                  </p>
                </div>
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
                >
                  <Icon aria-hidden="true" size={24} strokeWidth={1.9} />
                </span>
              </article>
            ))}
          </section>

          <section className="mt-10 grid gap-6 xl:grid-cols-[minmax(0,2.05fr)_minmax(320px,1fr)]">
            <MonthlyBorrowChart items={data.monthlyBorrows} />
            <StatusDonutChart items={data.borrowStatusBreakdown} />
          </section>
        </>
      )}
    </AppShell>
  );
}

function MonthlyBorrowChart({
  items,
}: {
  items: AdminDashboard["monthlyBorrows"];
}) {
  const maximum = Math.max(1, ...items.map((item) => item.count));
  const axisMaximum = Math.max(4, Math.ceil(maximum / 2) * 2);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-[#061a3a]">การยืมรายเดือน</h2>
      <p className="mt-1 text-xs text-slate-500">จำนวนคำขอยืมย้อนหลัง 6 เดือน</p>

      <div className="mt-7 flex h-72 gap-3">
        <div className="flex w-8 flex-col justify-between pb-8 text-right text-xs text-slate-500">
          <span>{axisMaximum}</span>
          <span>{Math.round(axisMaximum * 0.75)}</span>
          <span>{Math.round(axisMaximum * 0.5)}</span>
          <span>{Math.round(axisMaximum * 0.25)}</span>
          <span>0</span>
        </div>
        <div className="relative flex min-w-0 flex-1 items-end border-b border-l border-slate-300 pb-8">
          <div className="pointer-events-none absolute inset-x-0 bottom-8 top-0 flex flex-col justify-between">
            {[0, 1, 2, 3, 4].map((line) => (
              <span
                key={line}
                className="block border-t border-dashed border-slate-200"
              />
            ))}
          </div>
          <div className="relative z-10 flex h-full w-full items-end justify-around gap-2 px-2 sm:px-6">
            {items.map((item) => {
              const barHeight = (item.count / axisMaximum) * 100;
              return (
                <div
                  key={item.month}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                >
                  <span className="mb-1 text-xs font-semibold text-slate-600">
                    {item.count}
                  </span>
                  <div
                    title={`${formatThaiMonth(item.month)}: ${item.count} รายการ`}
                    className="w-full max-w-16 rounded-t-md bg-[#3f6de0] transition-[height] duration-500"
                    style={{
                      height: `${item.count === 0 ? 2 : Math.max(7, barHeight)}%`,
                    }}
                  />
                  <span className="absolute bottom-1 text-[11px] text-slate-500 sm:text-xs">
                    {formatThaiMonth(item.month)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

function StatusDonutChart({
  items,
}: {
  items: AdminDashboard["borrowStatusBreakdown"];
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const background = useMemo(() => {
    if (total === 0) return "#e2e8f0";
    let current = 0;
    const segments = items.map((item) => {
      const start = current;
      current += (item.count / total) * 360;
      return `${statusMeta[item.status].color} ${start}deg ${current}deg`;
    });
    return `conic-gradient(${segments.join(", ")})`;
  }, [items, total]);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-[#061a3a]">สัดส่วนสถานะ</h2>
      <p className="mt-1 text-xs text-slate-500">สถานะรายการยืมทั้งหมด</p>

      <div className="mt-7 flex flex-col items-center">
        <div
          className="relative h-48 w-48 rounded-full"
          style={{ background }}
          role="img"
          aria-label={`รายการยืมทั้งหมด ${total} รายการ`}
        >
          <div className="absolute inset-[28%] flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-3xl font-bold text-[#061a3a]">
              {total.toLocaleString("th-TH")}
            </span>
            <span className="text-[11px] text-slate-500">รายการทั้งหมด</span>
          </div>
        </div>

        <ul className="mt-7 grid w-full grid-cols-2 gap-x-5 gap-y-3">
          {items.map((item) => (
            <li
              key={item.status}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2 text-slate-600">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: statusMeta[item.status].color }}
                />
                <span className="truncate">{statusMeta[item.status].label}</span>
              </span>
              <strong className="text-slate-900">{item.count}</strong>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function formatThaiMonth(month: string) {
  return new Intl.DateTimeFormat("th-TH", { month: "short" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl bg-slate-200"
          />
        ))}
      </div>
      <div className="mt-10 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </>
  );
}
