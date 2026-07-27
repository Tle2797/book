"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { adminUserService } from "@/services/admin-user.service";
import type { AdminUserDetail } from "@/types/admin-user";
import type { Role } from "@/types/auth";

export default function AdminUserDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);

  useEffect(() => {
    if (Number.isInteger(id) && id > 0) {
      adminUserService.findOne(id).then(setDetail).catch(() => undefined);
    }
  }, [id]);

  const changeRole = async (role: Role) => {
    try {
      const user = await adminUserService.updateRole(id, role);
      setDetail((current) => (current ? { ...current, user } : current));
      toast.success("เปลี่ยนบทบาทแล้ว");
    } catch {
      toast.error("ไม่สามารถเปลี่ยนบทบาทได้");
    }
  };

  const changeStatus = async () => {
    if (!detail) return;
    try {
      const user = await adminUserService.updateStatus(
        id,
        !detail.user.isActive,
      );
      setDetail({ ...detail, user });
      toast.success(user.isActive ? "เปิดใช้งานบัญชีแล้ว" : "ระงับบัญชีแล้ว");
    } catch {
      toast.error("ไม่สามารถเปลี่ยนสถานะบัญชีได้");
    }
  };

  return (
    <AppShell requireAdmin>
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-2 text-sm font-medium text-blue-700"
      >
        <ArrowLeft size={17} />
        กลับไปรายชื่อผู้ใช้
      </Link>
      {!detail ? (
        <div className="mt-6 h-60 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <>
          <section className="mt-6 rounded-2xl border bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-950">
              {detail.user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {detail.user.username} · {detail.user.email}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <select
                value={detail.user.role}
                onChange={(event) => void changeRole(event.target.value as Role)}
                className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="USER">สมาชิก</option>
                <option value="ADMIN">แอดมิน</option>
              </select>
              <button
                type="button"
                onClick={() => void changeStatus()}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                  detail.user.isActive ? "bg-red-600" : "bg-emerald-600"
                }`}
              >
                {detail.user.isActive ? "ระงับบัญชี" : "เปิดใช้งานบัญชี"}
              </button>
            </div>
          </section>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <HistoryBox
              title="ประวัติการยืมล่าสุด"
              items={detail.borrows.map(
                (item) => `${item.book.title} · ${item.status}`,
              )}
            />
            <HistoryBox
              title="ประวัติการจองล่าสุด"
              items={detail.reservations.map(
                (item) => `${item.book.title} · ${item.status}`,
              )}
            />
          </div>
        </>
      )}
    </AppShell>
  );
}

function HistoryBox({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-2xl border bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-slate-950">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">ยังไม่มีประวัติ</p>
      ) : (
        <ul className="mt-4 divide-y text-sm text-slate-600">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="py-3">
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
