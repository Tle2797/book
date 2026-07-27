"use client";

import { KeyRound, Mail, Pencil, Phone, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/forms/image-uploader";
import { AppShell } from "@/components/layout/app-shell";
import { MemberPageHeader } from "@/components/layout/member-page-header";
import {
  ChangePasswordDialog,
  EditProfileDialog,
} from "@/components/profile/profile-dialogs";
import { getApiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";
import { userService } from "@/services/user.service";
import type { AuthUser } from "@/types/auth";

export default function ProfilePage() {
  return (
    <AppShell>
      <ProfileContent />
    </AppShell>
  );
}

function ProfileContent() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  useEffect(() => {
    authService
      .me()
      .then(setUser)
      .catch((requestError: unknown) => {
        setError(
          getApiErrorMessage(requestError, "ไม่สามารถโหลดข้อมูลโปรไฟล์ได้"),
        );
      });
  }, []);

  const updateUser = (updatedUser: AuthUser) => {
    setUser(updatedUser);
    window.dispatchEvent(
      new CustomEvent<AuthUser>("profile-updated", {
        detail: updatedUser,
      }),
    );
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!user) {
    return <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />;
  }

  const displayName =
    user.role === "ADMIN" &&
    user.name.trim().toLowerCase() === "system administrator"
      ? "ผู้ดูแลระบบ"
      : user.name;

  return (
    <>
      <MemberPageHeader
        icon={UserRound}
        eyebrow="บัญชีผู้ใช้งาน"
        title="โปรไฟล์ของฉัน"
        description={
          <>
          ตรวจสอบข้อมูลบัญชี รูปโปรไฟล์ และการรักษาความปลอดภัย
          </>
        }
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <ImageUploader
          label="รูปโปรไฟล์"
          currentImage={user.profileImage}
          aspectClass="aspect-square rounded-full"
          onUpload={async (file) => {
            try {
              const updated = await userService.uploadProfileImage(file);
              updateUser(updated);
              return updated.profileImage;
            } catch (requestError: unknown) {
              toast.error(
                getApiErrorMessage(
                  requestError,
                  "ไม่สามารถอัปโหลดรูปโปรไฟล์ได้",
                ),
              );
              throw requestError;
            }
          }}
          onRemove={async () => {
            try {
              updateUser(await userService.removeProfileImage());
            } catch (requestError: unknown) {
              toast.error(
                getApiErrorMessage(requestError, "ไม่สามารถลบรูปโปรไฟล์ได้"),
              );
              throw requestError;
            }
          }}
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <UserRound aria-hidden="true" size={24} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-950">
                {displayName}
              </h2>
              <p className="text-sm text-slate-500">{user.username}</p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <ProfileField icon={Mail} label="อีเมล" value={user.email} />
            <ProfileField
              icon={Phone}
              label="เบอร์โทรศัพท์"
              value={user.phone || "ยังไม่ได้ระบุ"}
            />
            <ProfileField
              icon={UserRound}
              label="บทบาท"
              value={user.role === "ADMIN" ? "ผู้ดูแลระบบ" : "สมาชิก"}
            />
          </dl>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-200 pt-6">
            <button
              type="button"
              onClick={() => setEditDialogOpen(true)}
              className="flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Pencil aria-hidden="true" size={16} />
              แก้ไขข้อมูล
            </button>
            <button
              type="button"
              onClick={() => setPasswordDialogOpen(true)}
              className="flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <KeyRound aria-hidden="true" size={16} />
              เปลี่ยนรหัสผ่าน
            </button>
          </div>
        </section>
      </div>

      {editDialogOpen ? (
        <EditProfileDialog
          user={user}
          onClose={() => setEditDialogOpen(false)}
          onSaved={(updatedUser) => {
            updateUser(updatedUser);
            setEditDialogOpen(false);
          }}
        />
      ) : null}

      {passwordDialogOpen ? (
        <ChangePasswordDialog
          onClose={() => setPasswordDialogOpen(false)}
          onSaved={() => setPasswordDialogOpen(false)}
        />
      ) : null}
    </>
  );
}

interface ProfileFieldProps {
  icon: typeof UserRound;
  label: string;
  value: string;
}

function ProfileField({
  icon: Icon,
  label,
  value,
}: ProfileFieldProps) {
  return (
    <div className="flex gap-3 rounded-xl border border-slate-200 p-4">
      <Icon aria-hidden="true" className="text-slate-400" size={18} />
      <div>
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
      </div>
    </div>
  );
}
