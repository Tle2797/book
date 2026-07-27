"use client";

import {
  Bell,
  BookCheck,
  BookOpen,
  Bookmark,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  UserRound,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { NotificationDropdown } from "@/components/notifications/notification-dropdown";
import { getMediaUrl } from "@/lib/media-url";
import { dashboardService } from "@/services/dashboard.service";
import type { AuthUser } from "@/types/auth";

interface AdminShellProps {
  children: ReactNode;
  user: AuthUser;
  onLogout: () => void;
}

const navigation = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/books", label: "จัดการหนังสือ", icon: BookOpen },
  { href: "/admin/categories", label: "หมวดหมู่หนังสือ", icon: FolderTree },
  { href: "/admin/borrows/requests", label: "คำขอยืม", icon: ClipboardList },
  { href: "/admin/borrows/active", label: "หนังสือที่กำลังยืม", icon: BookCheck },
  { href: "/admin/borrows/returns", label: "รับคืนหนังสือ", icon: RotateCcw },
  { href: "/admin/borrows/overdue", label: "หนังสือเกินกำหนด", icon: CalendarClock },
  { href: "/admin/reservations", label: "จัดการการจอง", icon: Bookmark },
  { href: "/admin/users", label: "จัดการผู้ใช้งาน", icon: Users },
  { href: "/admin/notifications", label: "การแจ้งเตือน", icon: Bell },
  { href: "/profile", label: "โปรไฟล์", icon: UserRound },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/admin/dashboard" || href === "/profile") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children, user, onLogout }: AdminShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuCounts, setMenuCounts] = useState<Record<string, number>>({});
  const profileImage = getMediaUrl(user.profileImage);
  const displayName =
    user.name.trim().toLowerCase() === "system administrator"
      ? "ผู้ดูแลระบบ"
      : user.name;

  useEffect(() => {
    let active = true;
    const loadCounts = () => {
      dashboardService
        .getAdmin()
        .then((data) => {
          if (!active) return;
          setMenuCounts({
            "/admin/borrows/requests": data.pendingBorrows,
            "/admin/borrows/active": data.activeBorrows,
            "/admin/borrows/overdue": data.overdueBorrows,
          });
        })
        .catch(() => undefined);
    };

    loadCounts();
    const intervalId = window.setInterval(loadCounts, 30_000);
    window.addEventListener("focus", loadCounts);
    window.addEventListener("borrow-counts-changed", loadCounts);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", loadCounts);
      window.removeEventListener("borrow-counts-changed", loadCounts);
    };
  }, []);

  const sidebar = (
    <div className="flex h-full flex-col bg-[#071b3a] text-slate-200">
      <Link
        href="/admin/dashboard"
        onClick={() => setMenuOpen(false)}
        className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-6"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#3f6de0] text-white shadow-lg shadow-blue-950/30">
          <BookOpen aria-hidden="true" size={23} />
        </span>
        <span>
          <span className="block text-lg font-bold text-white">Library MS</span>
          <span className="block text-[11px] text-slate-400">แผงควบคุมแอดมิน</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(pathname, href);
          const count = menuCounts[href] ?? 0;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] font-medium transition ${
                active
                  ? "bg-[#3f6de0] text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {count > 0 ? (
                <span
                  className="ml-auto min-w-6 rounded-full bg-red-500 px-1.5 text-center text-[11px] font-bold leading-6 text-white shadow-sm"
                  aria-label={`${count} รายการ`}
                >
                  {count > 99 ? "99+" : count}
                </span>
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onLogout}
          className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl bg-red-600 px-4 py-2.5 text-left text-[15px] font-semibold text-white transition hover:bg-red-700"
        >
          <LogOut aria-hidden="true" size={19} strokeWidth={1.8} />
          ออกจากระบบ
        </button>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#eef5fb]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">
        {sidebar}
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="ปิดเมนู"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative h-full w-[min(18rem,86vw)] shadow-2xl">
            {sidebar}
            <button
              type="button"
              aria-label="ปิดเมนู"
              onClick={() => setMenuOpen(false)}
              className="absolute right-3 top-5 rounded-lg p-2 text-slate-300 hover:bg-white/10"
            >
              <X size={20} />
            </button>
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
          <button
            type="button"
            aria-label="เปิดเมนู"
            onClick={() => setMenuOpen(true)}
            className="rounded-xl border border-slate-200 p-2.5 text-slate-700 lg:hidden"
          >
            <Menu size={20} />
          </button>
          <div className="hidden lg:block" />

          <div className="flex items-center gap-4">
            <NotificationDropdown />
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-slate-50"
            >
              {profileImage ? (
                <span
                  role="img"
                  aria-label={`รูปโปรไฟล์ของ ${user.name}`}
                  className="h-10 w-10 rounded-full bg-slate-100 bg-cover bg-center"
                  style={{ backgroundImage: `url("${profileImage}")` }}
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <UserRound aria-hidden="true" size={22} />
                </span>
              )}
              <span className="hidden text-left sm:block">
                <span className="block max-w-40 truncate text-sm font-semibold text-slate-900">
                  {displayName}
                </span>
                <span className="block text-xs text-slate-500">
                  {user.username}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className="hidden text-slate-500 sm:block"
                size={17}
              />
            </Link>
          </div>
        </header>

        <main className="min-h-[calc(100vh-76px)] px-4 py-8 sm:px-8 xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
