"use client";

import {
  BookOpen,
  Bell,
  CalendarClock,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { clearAccessToken, getAccessToken } from "@/lib/auth-token";
import { getMediaUrl } from "@/lib/media-url";
import { NotificationDropdown } from "@/components/notifications/notification-dropdown";
import { AdminShell } from "@/components/layout/admin-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { authService } from "@/services/auth.service";
import type { AuthUser } from "@/types/auth";

interface AppShellProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

const userNavigation = [
  { href: "/dashboard", label: "หน้าหลัก", icon: LayoutDashboard },
  { href: "/books", label: "ค้นหาหนังสือ", icon: BookOpen },
  { href: "/my-borrows", label: "การยืมของฉัน", icon: ClipboardList },
  { href: "/my-reservations", label: "การจองของฉัน", icon: CalendarClock },
  { href: "/borrow-history", label: "ประวัติยืม–คืน", icon: History },
  { href: "/notifications", label: "การแจ้งเตือน", icon: Bell },
  { href: "/profile", label: "โปรไฟล์", icon: UserRound },
];

export function AppShell({
  children,
  requireAdmin = false,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }

    authService
      .me()
      .then((currentUser) => {
        if (requireAdmin && currentUser.role !== "ADMIN") {
          toast.error("หน้านี้สำหรับผู้ดูแลระบบเท่านั้น");
          router.replace("/dashboard");
          return;
        }
        setUser(currentUser);
      })
      .catch(() => {
        clearAccessToken();
        router.replace("/login");
      })
      .finally(() => setIsLoading(false));
  }, [requireAdmin, router]);

  useEffect(() => {
    const updateProfile = (event: Event) => {
      const updatedUser = (event as CustomEvent<AuthUser>).detail;
      if (updatedUser) {
        setUser(updatedUser);
        return;
      }
      authService.me().then(setUser).catch(() => undefined);
    };

    window.addEventListener("profile-updated", updateProfile);
    return () => window.removeEventListener("profile-updated", updateProfile);
  }, []);

  const logout = () => {
    clearAccessToken();
    setLogoutDialogOpen(false);
    toast.success("ออกจากระบบแล้ว");
    router.replace("/login");
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        กำลังตรวจสอบบัญชี...
      </main>
    );
  }

  if (!user || (requireAdmin && user.role !== "ADMIN")) {
    return null;
  }

  if (user.role === "ADMIN") {
    return (
      <>
        <AdminShell
          user={user}
          onLogout={() => setLogoutDialogOpen(true)}
        >
          {children}
        </AdminShell>
        <ConfirmDialog
          open={logoutDialogOpen}
          title="ยืนยันการออกจากระบบ"
          description="ต้องการออกจากระบบใช่หรือไม่? คุณจะต้องเข้าสู่ระบบอีกครั้งเพื่อใช้งานต่อ"
          confirmLabel="ออกจากระบบ"
          onClose={() => setLogoutDialogOpen(false)}
          onConfirm={logout}
        />
      </>
    );
  }

  const profileImage = getMediaUrl(user.profileImage);

  return (
    <div className="min-h-screen bg-[#f3f7fb]">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-200">
              <BookOpen aria-hidden="true" size={22} />
            </span>
            <div>
              <p className="font-bold tracking-tight text-slate-950">
                ห้องสมุดออนไลน์
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                ระบบยืม–คืนหนังสือ
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationDropdown />
            <Link
              href="/profile"
              className="hidden items-center gap-3 rounded-xl border border-transparent px-2 py-1.5 transition hover:border-slate-200 hover:bg-slate-50 sm:flex"
            >
              {profileImage ? (
                <span
                  role="img"
                  aria-label={`รูปโปรไฟล์ของ ${user.name}`}
                  className="h-10 w-10 rounded-full bg-slate-100 bg-cover bg-center ring-2 ring-white shadow-sm"
                  style={{ backgroundImage: `url("${profileImage}")` }}
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                  <UserRound aria-hidden="true" size={20} />
                </span>
              )}
              <span className="text-left">
                <span className="block max-w-40 truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </span>
                <span className="block max-w-40 truncate text-xs text-slate-500">
                  {user.username}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setLogoutDialogOpen(true)}
              className="hidden h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 md:flex"
            >
              <LogOut aria-hidden="true" size={16} />
              ออกจากระบบ
            </button>

            <button
              type="button"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-700 md:hidden"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-label={isMenuOpen ? "ปิดเมนู" : "เปิดเมนู"}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <nav className="hidden border-t border-slate-100 md:block">
          <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-6 py-2 lg:px-8">
            {userNavigation.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href ||
                (href !== "/dashboard" && pathname.startsWith(`${href}/`));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <Icon aria-hidden="true" size={17} />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>

        {isMenuOpen ? (
          <div className="border-t border-slate-200 bg-white p-4 shadow-xl md:hidden">
            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              {profileImage ? (
                <span
                  role="img"
                  aria-label={`รูปโปรไฟล์ของ ${user.name}`}
                  className="h-11 w-11 rounded-full bg-slate-100 bg-cover bg-center"
                  style={{ backgroundImage: `url("${profileImage}")` }}
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                  <UserRound aria-hidden="true" size={21} />
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {user.username}
                </span>
              </span>
            </div>
            <nav className="grid gap-1">
              {userNavigation.map(({ href, label, icon: Icon }) => {
                const active =
                  pathname === href ||
                  (href !== "/dashboard" && pathname.startsWith(`${href}/`));
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold ${
                      active
                        ? "bg-blue-600 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon aria-hidden="true" size={18} />
                    {label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => setLogoutDialogOpen(true)}
                className="mt-2 flex min-h-11 items-center gap-3 rounded-xl bg-red-600 px-3.5 text-left text-sm font-semibold text-white hover:bg-red-700"
              >
                <LogOut aria-hidden="true" size={18} />
                ออกจากระบบ
              </button>
            </nav>
          </div>
        ) : null}
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {children}
      </main>
      <ConfirmDialog
        open={logoutDialogOpen}
        title="ยืนยันการออกจากระบบ"
        description="ต้องการออกจากระบบใช่หรือไม่? คุณจะต้องเข้าสู่ระบบอีกครั้งเพื่อใช้งานต่อ"
        confirmLabel="ออกจากระบบ"
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={logout}
      />
    </div>
  );
}
