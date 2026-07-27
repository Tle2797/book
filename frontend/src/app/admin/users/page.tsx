"use client";

import {
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CreateUserDialog,
  EditUserDialog,
  ResetUserPasswordDialog,
} from "@/components/admin/admin-user-dialogs";
import { AppShell } from "@/components/layout/app-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { adminUserService } from "@/services/admin-user.service";
import type { AdminUsersResponse } from "@/types/admin-user";
import type { AuthUser, Role } from "@/types/auth";

const emptyMeta: AdminUsersResponse["meta"] = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

export default function AdminUsersPage() {
  const [items, setItems] = useState<AuthUser[]>([]);
  const [meta, setMeta] = useState(emptyMeta);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim());
  const [role, setRole] = useState<"" | Role>("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [passwordUser, setPasswordUser] = useState<AuthUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<AuthUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  useEffect(() => {
    let active = true;

    adminUserService
      .findAll({
        search: search || undefined,
        role: role || undefined,
        page,
        limit: 10,
      })
      .then((response) => {
        if (!active) return;
        setItems(response.data);
        setMeta(response.meta);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          getApiErrorMessage(
            requestError,
            "ไม่สามารถโหลดรายชื่อผู้ใช้งานได้",
          ),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, refreshKey, role, search]);

  const confirmDelete = async () => {
    if (!deletingUser) return;
    setIsDeleting(true);
    try {
      await adminUserService.remove(deletingUser.id);
      toast.success("ลบผู้ใช้งานเรียบร้อยแล้ว");
      setDeletingUser(null);
      if (items.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        setIsLoading(true);
        setRefreshKey((current) => current + 1);
      }
    } catch (requestError: unknown) {
      toast.error(getApiErrorMessage(requestError, "ไม่สามารถลบผู้ใช้งานได้"));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell requireAdmin>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">
          จัดการผู้ใช้งาน
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          เพิ่ม ค้นหา แก้ไข และกำหนดบทบาทบัญชีผู้ใช้งาน
        </p>
      </div>

      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(240px,1fr)_180px]">
        <label className="relative">
          <span className="sr-only">ค้นหาผู้ใช้งาน</span>
          <Search
            className="absolute left-3 top-3 text-slate-400"
            aria-hidden="true"
            size={18}
          />
          <input
            value={searchInput}
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setSearchInput(event.target.value);
            }}
            placeholder="ค้นหาชื่อ Username หรืออีเมล"
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          />
        </label>

        <label>
          <span className="sr-only">กรองตามบทบาท</span>
          <select
            value={role}
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setRole(event.target.value as "" | Role);
            }}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100"
          >
            <option value="">ทุกบทบาท</option>
            <option value="USER">สมาชิก</option>
            <option value="ADMIN">แอดมิน</option>
          </select>
        </label>

      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => setCreateDialogOpen(true)}
          className="flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus aria-hidden="true" size={17} />
          เพิ่มผู้ใช้งาน
        </button>
      </div>

      <section className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-950">
            ผู้ใช้งานทั้งหมด {meta.total} รายการ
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
            ไม่พบผู้ใช้งาน
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-20 px-4 py-3 text-center font-medium">
                    ลำดับ
                  </th>
                  <th className="w-24 px-4 py-3 font-medium">รูป</th>
                  <th className="min-w-52 px-4 py-3 font-medium">
                    ชื่อ–นามสกุล
                  </th>
                  <th className="min-w-44 px-4 py-3 font-medium">
                    ชื่อผู้ใช้งาน
                  </th>
                  <th className="min-w-60 px-4 py-3 font-medium">อีเมล</th>
                  <th className="px-5 py-3 text-center font-medium">บทบาท</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((user, index) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 text-center font-medium text-slate-500">
                      {(meta.page - 1) * meta.limit + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <UserAvatar user={user} />
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-950">
                        {user.role === "ADMIN" &&
                        user.name.trim().toLowerCase() ===
                          "system administrator"
                          ? "ผู้ดูแลระบบ"
                          : user.name}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-600">
                      {user.username}
                    </td>
                    <td className="px-4 py-4 text-slate-600">{user.email}</td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          user.role === "ADMIN"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {user.role === "ADMIN" ? "แอดมิน" : "สมาชิก"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingUser(user)}
                          className="rounded-lg bg-amber-400 p-2 text-amber-950 hover:bg-amber-500"
                          aria-label={`แก้ไขข้อมูล ${user.name}`}
                          title="แก้ไขข้อมูล"
                        >
                          <Pencil aria-hidden="true" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPasswordUser(user)}
                          className="rounded-lg bg-blue-600 p-2 text-white hover:bg-blue-700"
                          aria-label={`ตั้งรหัสผ่านใหม่ ${user.name}`}
                          title="ตั้งรหัสผ่านใหม่"
                        >
                          <KeyRound aria-hidden="true" size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingUser(user)}
                          className="rounded-lg bg-red-600 p-2 text-white hover:bg-red-700"
                          aria-label={`ลบ ${user.name}`}
                          title="ลบผู้ใช้งาน"
                        >
                          <Trash2 aria-hidden="true" size={16} />
                        </button>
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
        page={meta.page}
        totalPages={meta.totalPages}
        onChange={(nextPage) => {
          setIsLoading(true);
          setPage(nextPage);
        }}
      />

      {editingUser ? (
        <EditUserDialog
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={(updatedUser) => {
            setItems((current) =>
              current.map((item) =>
                item.id === updatedUser.id ? updatedUser : item,
              ),
            );
            setEditingUser(null);
          }}
        />
      ) : null}

      {createDialogOpen ? (
        <CreateUserDialog
          onClose={() => setCreateDialogOpen(false)}
          onSaved={() => {
            setCreateDialogOpen(false);
            setPage(1);
            setIsLoading(true);
            setRefreshKey((current) => current + 1);
          }}
        />
      ) : null}

      {passwordUser ? (
        <ResetUserPasswordDialog
          user={passwordUser}
          onClose={() => setPasswordUser(null)}
          onSaved={() => setPasswordUser(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deletingUser)}
        title="ยืนยันการลบผู้ใช้งาน"
        description={
          deletingUser
            ? `ต้องการลบ “${deletingUser.name}” (${deletingUser.username}) ใช่หรือไม่? บัญชีที่มีประวัติยืมหรือจองจะลบไม่ได้ เพื่อรักษาประวัติของระบบ`
            : ""
        }
        confirmLabel="ลบผู้ใช้งาน"
        isLoading={isDeleting}
        onClose={() => setDeletingUser(null)}
        onConfirm={() => void confirmDelete()}
      />
    </AppShell>
  );
}

function UserAvatar({ user }: { user: AuthUser }) {
  const profileImageUrl = getMediaUrl(user.profileImage);

  if (!profileImageUrl) {
    return (
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <UserRound aria-hidden="true" size={20} />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={`รูปโปรไฟล์ ${user.name}`}
      className="block h-12 w-12 rounded-full bg-slate-100 bg-cover bg-center shadow-sm"
      style={{ backgroundImage: `url("${profileImageUrl}")` }}
    />
  );
}
