"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { notificationService } from "@/services/notification.service";
import type { Notification } from "@/types/notification";

export function NotificationDropdown() {
  const [items, setItems] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    notificationService
      .findMine({ limit: 5 })
      .then((response) => {
        setItems(response.data);
        setUnreadCount(response.unreadCount);
      })
      .catch(() => undefined);
  }, []);

  const read = async (item: Notification) => {
    if (!item.isRead) {
      await notificationService.markRead(item.id);
      setItems((current) =>
        current.map((value) =>
          value.id === item.id ? { ...value, isRead: true } : value,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="relative rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"
        aria-label="การแจ้งเตือน"
      >
        <Bell size={18} />
        {unreadCount > 0 ? (
          <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] font-bold leading-5 text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="font-semibold text-slate-900">การแจ้งเตือน</p>
            <span className="text-xs text-slate-500">
              ยังไม่อ่าน {unreadCount}
            </span>
          </div>
          <div className="max-h-80 divide-y overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                ไม่มีการแจ้งเตือน
              </p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void read(item)}
                  className={`block w-full px-4 py-3 text-left hover:bg-slate-50 ${
                    item.isRead ? "" : "bg-blue-50/60"
                  }`}
                >
                  <p className="text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {item.message}
                  </p>
                </button>
              ))
            )}
          </div>
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t px-4 py-3 text-center text-sm font-semibold text-blue-700"
          >
            ดูทั้งหมด
          </Link>
        </div>
      ) : null}
    </div>
  );
}
