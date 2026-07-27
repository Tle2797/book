"use client";

import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatThaiDate } from "@/components/borrows/my-borrow-list";
import { AppShell } from "@/components/layout/app-shell";
import { MemberPageHeader } from "@/components/layout/member-page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { getApiErrorMessage } from "@/lib/api";
import { notificationService } from "@/services/notification.service";
import type { Notification } from "@/types/notification";

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deletingNotification, setDeletingNotification] =
    useState<Notification | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    notificationService
      .findMine({ page, limit: 20 })
      .then((response) => {
        setItems(response.data);
        setUnreadCount(response.unreadCount);
        setTotalPages(response.meta.totalPages);
      })
      .catch((error: unknown) =>
        toast.error(getApiErrorMessage(error, "โหลดการแจ้งเตือนไม่สำเร็จ")),
      )
      .finally(() => setLoading(false));
  }, [page]);

  const markAll = async () => {
    await notificationService.markAllRead();
    setItems((current) =>
      current.map((item) => ({ ...item, isRead: true })),
    );
    setUnreadCount(0);
    toast.success("ทำเครื่องหมายว่าอ่านทั้งหมดแล้ว");
  };

  const remove = async () => {
    if (!deletingNotification) return;
    setIsDeleting(true);
    try {
      await notificationService.remove(deletingNotification.id);
      setItems((current) =>
        current.filter((item) => item.id !== deletingNotification.id),
      );
      setDeletingNotification(null);
      toast.success("ลบการแจ้งเตือนแล้ว");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ลบการแจ้งเตือนไม่สำเร็จ"));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell>
      <MemberPageHeader
        icon={Bell}
        eyebrow="ศูนย์การแจ้งเตือน"
        title="การแจ้งเตือน"
        description={
          <>
            มีรายการที่ยังไม่อ่าน {unreadCount} รายการ
          </>
        }
        actions={
          <button
            type="button"
            onClick={() => void markAll()}
            className="flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck aria-hidden="true" size={17} />
            อ่านทั้งหมด
          </button>
        }
      />
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            กำลังโหลด...
          </p>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="mx-auto text-slate-400" size={38} />
            <p className="mt-3 text-sm text-slate-500">ไม่มีการแจ้งเตือน</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <article
                key={item.id}
                className={`flex gap-4 p-5 ${item.isRead ? "" : "bg-blue-50/50"}`}
              >
                <Bell className="mt-1 shrink-0 text-blue-600" size={18} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    {formatThaiDate(item.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeletingNotification(item)}
                  className="self-start rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label="ลบ"
                >
                  <Trash2 size={17} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      <ConfirmDialog
        open={Boolean(deletingNotification)}
        title="ยืนยันการลบการแจ้งเตือน"
        description={
          deletingNotification
            ? `ต้องการลบการแจ้งเตือน “${deletingNotification.title}” ใช่หรือไม่?`
            : ""
        }
        confirmLabel="ลบการแจ้งเตือน"
        isLoading={isDeleting}
        onClose={() => setDeletingNotification(null)}
        onConfirm={() => void remove()}
      />
    </AppShell>
  );
}
