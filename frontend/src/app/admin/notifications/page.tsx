"use client";

import {
  BellRing,
  CheckCircle2,
  Search,
  Send,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api";
import { getMediaUrl } from "@/lib/media-url";
import { adminUserService } from "@/services/admin-user.service";
import { notificationService } from "@/services/notification.service";
import type { AuthUser } from "@/types/auth";

type RecipientMode = "all" | "individual";

export default function AdminNotificationsPage() {
  const [recipientMode, setRecipientMode] = useState<RecipientMode>("all");
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);
  const [userSearchInput, setUserSearchInput] = useState("");
  const userSearch = useDebouncedValue(userSearchInput.trim());
  const [userOptions, setUserOptions] = useState<AuthUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);

  useEffect(() => {
    if (recipientMode !== "individual" || selectedUser) return;
    let active = true;
    adminUserService
      .findAll({
        search: userSearch || undefined,
        role: "USER",
        isActive: true,
        page: 1,
        limit: 10,
      })
      .then((response) => {
        if (active) setUserOptions(response.data);
      })
      .catch(() => {
        if (active) setUserOptions([]);
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [recipientMode, selectedUser, userSearch]);

  const requestSend = (event: FormEvent) => {
    event.preventDefault();
    if (recipientMode === "individual" && !selectedUser) {
      toast.error("กรุณาเลือกผู้รับการแจ้งเตือน");
      return;
    }
    setConfirmSendOpen(true);
  };

  const submit = async () => {
    setSending(true);
    try {
      const result = await notificationService.send({
        userId:
          recipientMode === "individual" ? selectedUser?.id : undefined,
        title: title.trim(),
        message: message.trim(),
        type: "GENERAL",
      });
      toast.success(`ส่งการแจ้งเตือนสำเร็จ ${result.sent} คน`);
      setConfirmSendOpen(false);
      setTitle("");
      setMessage("");
      if (recipientMode === "individual") {
        setSelectedUser(null);
        setUserSearchInput("");
      }
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ส่งการแจ้งเตือนไม่สำเร็จ"));
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell requireAdmin>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">การแจ้งเตือน</h1>
        <p className="mt-1 text-sm text-slate-600">
          จัดส่งข่าวสารและข้อความสำคัญให้สมาชิกอย่างเป็นระบบ
        </p>
      </div>

      <form
        onSubmit={requestSend}
        className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <BellRing aria-hidden="true" size={22} />
          </span>
          <div>
            <h2 className="font-semibold text-slate-950">
              ส่งการแจ้งเตือนใหม่
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              เลือกกลุ่มผู้รับและตรวจสอบข้อความก่อนส่ง
            </p>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <FieldLabel label="หัวข้อการแจ้งเตือน" required>
              <input
                required
                minLength={2}
                maxLength={200}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="เช่น แจ้งกำหนดการปิดปรับปรุงห้องสมุด"
                className={inputClass}
              />
              <CharacterCount current={title.length} maximum={200} />
            </FieldLabel>

            <FieldLabel label="รายละเอียด" required>
              <textarea
                required
                minLength={2}
                maxLength={2000}
                rows={8}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="พิมพ์รายละเอียดที่ต้องการแจ้งให้สมาชิกทราบ..."
                className={`${inputClass} h-auto resize-y py-3 leading-6`}
              />
              <CharacterCount current={message.length} maximum={2000} />
            </FieldLabel>
          </div>

          <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
            <h3 className="font-semibold text-slate-950">เลือกผู้รับ</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              ส่งถึงสมาชิกทั้งหมด หรือค้นหาสมาชิกจากชื่อ–นามสกุล
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <RecipientModeButton
                active={recipientMode === "all"}
                icon={Users}
                label="สมาชิกทั้งหมด"
                onClick={() => {
                  setRecipientMode("all");
                  setSelectedUser(null);
                }}
              />
              <RecipientModeButton
                active={recipientMode === "individual"}
                icon={UserRound}
                label="เฉพาะบุคคล"
                onClick={() => {
                  setLoadingUsers(true);
                  setRecipientMode("individual");
                }}
              />
            </div>

            {recipientMode === "all" ? (
              <div className="mt-4 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <CheckCircle2
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-600"
                  size={19}
                />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    สมาชิกที่เปิดใช้งานทั้งหมด
                  </p>
                  <p className="mt-1 text-xs leading-5 text-emerald-700">
                    ระบบจะส่งข้อความนี้ให้บัญชีสมาชิกที่เปิดใช้งานทุกคน
                  </p>
                </div>
              </div>
            ) : selectedUser ? (
              <SelectedRecipient
                user={selectedUser}
                onRemove={() => {
                  setLoadingUsers(true);
                  setSelectedUser(null);
                  setUserSearchInput("");
                }}
              />
            ) : (
              <div className="mt-4">
                <label className="relative block">
                  <span className="sr-only">ค้นหาชื่อผู้ใช้งาน</span>
                  <Search
                    aria-hidden="true"
                    className="absolute left-3 top-3 text-slate-400"
                    size={18}
                  />
                  <input
                    value={userSearchInput}
                    onChange={(event) => {
                      setLoadingUsers(true);
                      setUserSearchInput(event.target.value)
                    }}
                    placeholder="ค้นหาชื่อ–นามสกุล..."
                    className={`${inputClass} pl-10`}
                  />
                </label>
                <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                  {loadingUsers ? (
                    <p className="p-5 text-center text-xs text-slate-500">
                      กำลังค้นหาสมาชิก...
                    </p>
                  ) : userOptions.length === 0 ? (
                    <p className="p-5 text-center text-xs text-slate-500">
                      ไม่พบสมาชิก
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {userOptions.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-blue-50"
                        >
                          <RecipientAvatar user={user} />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {user.name}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {user.username} · {user.email}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>

        <footer className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-500">
            กรุณาตรวจสอบผู้รับ หัวข้อ และรายละเอียดก่อนกดส่ง
          </p>
          <button
            type="submit"
            disabled={sending}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send aria-hidden="true" size={17} />
            {sending ? "กำลังส่ง..." : "ส่งการแจ้งเตือน"}
          </button>
        </footer>
      </form>
      <ConfirmDialog
        open={confirmSendOpen}
        title="ยืนยันการส่งการแจ้งเตือน"
        description={
          recipientMode === "all"
            ? `ต้องการส่ง “${title.trim()}” ถึงสมาชิกที่เปิดใช้งานทั้งหมดใช่หรือไม่? เมื่อส่งแล้วไม่สามารถเรียกคืนได้`
            : `ต้องการส่ง “${title.trim()}” ถึง ${selectedUser?.name ?? "ผู้ใช้ที่เลือก"} ใช่หรือไม่? เมื่อส่งแล้วไม่สามารถเรียกคืนได้`
        }
        confirmLabel="ยืนยันการส่ง"
        isLoading={sending}
        onClose={() => setConfirmSendOpen(false)}
        onConfirm={() => void submit()}
      />
    </AppShell>
  );
}

function FieldLabel({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </span>
      {children}
    </label>
  );
}

function CharacterCount({
  current,
  maximum,
}: {
  current: number;
  maximum: number;
}) {
  return (
    <span className="mt-1 block text-right text-[11px] text-slate-400">
      {current.toLocaleString("th-TH")}/{maximum.toLocaleString("th-TH")}
    </span>
  );
}

function RecipientModeButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: typeof Users;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
        active
          ? "border-blue-600 bg-blue-600 text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
      }`}
    >
      <Icon aria-hidden="true" size={20} />
      {label}
    </button>
  );
}

function SelectedRecipient({
  user,
  onRemove,
}: {
  user: AuthUser;
  onRemove: () => void;
}) {
  return (
    <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex items-start gap-3">
        <RecipientAvatar user={user} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-950">
            {user.name}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-600">
            {user.username}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-red-600"
          aria-label="เปลี่ยนผู้รับ"
          title="เปลี่ยนผู้รับ"
        >
          <X aria-hidden="true" size={17} />
        </button>
      </div>
    </div>
  );
}

function RecipientAvatar({ user }: { user: AuthUser }) {
  const image = getMediaUrl(user.profileImage);
  if (image) {
    return (
      <span
        role="img"
        aria-label={`รูปโปรไฟล์ ${user.name}`}
        className="h-10 w-10 shrink-0 rounded-full bg-slate-100 bg-cover bg-center"
        style={{ backgroundImage: `url("${image}")` }}
      />
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
      <UserRound aria-hidden="true" size={19} />
    </span>
  );
}

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-3 focus:ring-blue-100";
