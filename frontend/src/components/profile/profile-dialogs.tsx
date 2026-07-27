"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Save, UserRoundPen, X } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PasswordInput } from "@/components/forms/password-input";
import { getApiErrorMessage } from "@/lib/api";
import { userService } from "@/services/user.service";
import type { AuthUser } from "@/types/auth";

const profileSchema = z.object({
  name: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล").max(120),
  email: z.string().trim().email("รูปแบบอีเมลไม่ถูกต้อง").max(255),
  phone: z.string().trim().max(30),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "กรุณากรอกรหัสผ่านปัจจุบัน"),
    newPassword: z
      .string()
      .min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร")
      .max(72),
    confirmPassword: z.string().min(6, "กรุณายืนยันรหัสผ่านใหม่").max(72),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน",
  });

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;

interface BaseDialogProps {
  onClose: () => void;
}

export function EditProfileDialog({
  user,
  onClose,
  onSaved,
}: BaseDialogProps & {
  user: AuthUser;
  onSaved: (user: AuthUser) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name:
        user.role === "ADMIN" &&
        user.name.trim().toLowerCase() === "system administrator"
          ? "ผู้ดูแลระบบ"
          : user.name,
      email: user.email,
      phone: user.phone ?? "",
    },
  });

  useDialogBehavior(onClose, isSubmitting);

  const submit = async (values: ProfileValues) => {
    try {
      const updated = await userService.updateProfile({
        ...values,
        phone: values.phone || undefined,
      });
      toast.success("แก้ไขข้อมูลโปรไฟล์เรียบร้อยแล้ว");
      onSaved(updated);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถแก้ไขข้อมูลโปรไฟล์ได้"));
    }
  };

  return (
    <ProfileDialogCard
      title="แก้ไขข้อมูลโปรไฟล์"
      description={`ชื่อผู้ใช้งาน: ${user.username}`}
      icon={<UserRoundPen aria-hidden="true" size={21} />}
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <FormField
            label="ชื่อ–นามสกุล"
            error={errors.name?.message}
            className="sm:col-span-2"
          >
            <input
              className={inputClass(Boolean(errors.name))}
              {...register("name")}
            />
          </FormField>
          <FormField label="อีเมล" error={errors.email?.message}>
            <input
              type="email"
              className={inputClass(Boolean(errors.email))}
              {...register("email")}
            />
          </FormField>
          <FormField label="เบอร์โทรศัพท์" error={errors.phone?.message}>
            <input
              type="tel"
              placeholder="ไม่บังคับ"
              className={inputClass(Boolean(errors.phone))}
              {...register("phone")}
            />
          </FormField>
        </div>
        <DialogFooter
          label="บันทึกข้อมูล"
          isSubmitting={isSubmitting}
          onClose={onClose}
        />
      </form>
    </ProfileDialogCard>
  );
}

export function ChangePasswordDialog({
  onClose,
  onSaved,
}: BaseDialogProps & { onSaved: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  useDialogBehavior(onClose, isSubmitting);

  const submit = async (values: PasswordValues) => {
    try {
      const response = await userService.changePassword(values);
      toast.success(response.message);
      reset();
      onSaved();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถเปลี่ยนรหัสผ่านได้"));
    }
  };

  return (
    <ProfileDialogCard
      title="เปลี่ยนรหัสผ่าน"
      description="ยืนยันรหัสผ่านปัจจุบันก่อนกำหนดรหัสผ่านใหม่"
      icon={<KeyRound aria-hidden="true" size={21} />}
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <div className="space-y-4 p-5 sm:p-6">
          <FormField
            label="รหัสผ่านปัจจุบัน"
          >
            <PasswordInput
              autoComplete="current-password"
              error={errors.currentPassword?.message}
              {...register("currentPassword")}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="รหัสผ่านใหม่"
            >
              <PasswordInput
                autoComplete="new-password"
                error={errors.newPassword?.message}
                {...register("newPassword")}
              />
            </FormField>
            <FormField
              label="ยืนยันรหัสผ่านใหม่"
            >
              <PasswordInput
                autoComplete="new-password"
                error={errors.confirmPassword?.message}
                {...register("confirmPassword")}
              />
            </FormField>
          </div>
        </div>
        <DialogFooter
          label="เปลี่ยนรหัสผ่าน"
          isSubmitting={isSubmitting}
          onClose={onClose}
        />
      </form>
    </ProfileDialogCard>
  );
}

function ProfileDialogCard({
  title,
  description,
  icon,
  isSubmitting,
  onClose,
  children,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  isSubmitting: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="ปิดหน้าต่าง"
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              {icon}
            </span>
            <div>
              <h2
                id="profile-dialog-title"
                className="text-lg font-bold text-slate-950"
              >
                {title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">{description}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            aria-label="ปิด"
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function DialogFooter({
  label,
  isSubmitting,
  onClose,
}: {
  label: string;
  isSubmitting: boolean;
  onClose: () => void;
}) {
  return (
    <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
      <button
        type="button"
        disabled={isSubmitting}
        onClick={onClose}
        className="h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
      >
        ยกเลิก
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        <Save aria-hidden="true" size={17} />
        {isSubmitting ? "กำลังบันทึก..." : label}
      </button>
    </footer>
  );
}

function FormField({
  label,
  error,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : null}
    </label>
  );
}

function inputClass(hasError: boolean) {
  return `h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
    hasError ? "border-red-400" : "border-slate-300"
  }`;
}

function useDialogBehavior(onClose: () => void, isSubmitting: boolean) {
  useEffect(() => {
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) onClose();
    };
    document.addEventListener("keydown", closeWithEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeWithEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [isSubmitting, onClose]);
}
