"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  KeyRound,
  Save,
  UserPlus,
  UserRoundPen,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getApiErrorMessage } from "@/lib/api";
import { adminUserService } from "@/services/admin-user.service";
import type { AuthUser } from "@/types/auth";

const editUserSchema = z.object({
  name: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล").max(120),
  email: z.string().trim().email("รูปแบบอีเมลไม่ถูกต้อง").max(255),
  phone: z.string().trim().max(30),
  role: z.enum(["USER", "ADMIN"]),
});

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const createUserSchema = z
  .object({
    name: z.string().trim().min(2, "กรุณากรอกชื่อ–นามสกุล").max(120),
    username: z
      .string()
      .trim()
      .min(3, "ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร")
      .max(30)
      .regex(
        /^[a-zA-Z0-9_]+$/,
        "ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _",
      ),
    email: z.string().trim().email("รูปแบบอีเมลไม่ถูกต้อง").max(255),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^[0-9+\-()\s]{7,30}$/.test(value),
        "รูปแบบหมายเลขโทรศัพท์ไม่ถูกต้อง",
      ),
    role: z.enum(["USER", "ADMIN"]),
    password: z
      .string()
      .min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร")
      .max(72)
      .regex(
        passwordPattern,
        "ต้องมีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข และอักขระพิเศษ",
      ),
    confirmPassword: z.string().min(8, "กรุณายืนยันรหัสผ่าน").max(72),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน",
  });

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร")
      .max(72),
    confirmPassword: z.string().min(6, "กรุณายืนยันรหัสผ่าน").max(72),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน",
  });

type EditUserValues = z.infer<typeof editUserSchema>;
type CreateUserValues = z.infer<typeof createUserSchema>;
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

interface UserDialogProps {
  user: AuthUser;
  onClose: () => void;
}

export function EditUserDialog({
  user,
  onClose,
  onSaved,
}: UserDialogProps & { onSaved: (user: AuthUser) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditUserValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      role: user.role,
    },
  });

  useDialogBehavior(onClose, isSubmitting);

  const submit = async (values: EditUserValues) => {
    try {
      const updatedUser = await adminUserService.update(user.id, {
        ...values,
        phone: values.phone || undefined,
      });
      toast.success("แก้ไขข้อมูลผู้ใช้งานเรียบร้อยแล้ว");
      onSaved(updatedUser);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "ไม่สามารถแก้ไขข้อมูลผู้ใช้งานได้"),
      );
    }
  };

  return (
    <DialogCard
      title="แก้ไขข้อมูลผู้ใช้งาน"
      description={`บัญชี ${user.username}`}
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
          <FormField label="ชื่อผู้ใช้งาน">
            <input
              value={user.username}
              readOnly
              disabled
              className="h-11 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500"
            />
            <span className="mt-1 block text-[11px] text-slate-500">
              Username กำหนดตอนสร้างบัญชีและไม่สามารถเปลี่ยนได้
            </span>
          </FormField>
          <FormField label="อีเมล" error={errors.email?.message}>
            <input
              type="email"
              className={inputClass(Boolean(errors.email))}
              {...register("email")}
            />
          </FormField>
          <FormField
            label="เบอร์โทรศัพท์"
            error={errors.phone?.message}
          >
            <input
              type="tel"
              placeholder="ไม่บังคับ"
              className={inputClass(Boolean(errors.phone))}
              {...register("phone")}
            />
          </FormField>
          <FormField label="บทบาท" error={errors.role?.message}>
            <select
              className={inputClass(Boolean(errors.role))}
              {...register("role")}
            >
              <option value="USER">สมาชิก</option>
              <option value="ADMIN">แอดมิน</option>
            </select>
          </FormField>
        </div>
        <DialogFooter
          submitLabel="บันทึกข้อมูล"
          isSubmitting={isSubmitting}
          onClose={onClose}
        />
      </form>
    </DialogCard>
  );
}

export function CreateUserDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (user: AuthUser) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      phone: "",
      role: "USER",
      password: "",
      confirmPassword: "",
    },
  });

  useDialogBehavior(onClose, isSubmitting);

  const submit = async (values: CreateUserValues) => {
    try {
      const createdUser = await adminUserService.create({
        ...values,
        username: values.username.toLowerCase(),
        email: values.email.toLowerCase(),
        phone: values.phone || undefined,
      });
      toast.success("เพิ่มผู้ใช้งานเรียบร้อยแล้ว");
      onSaved(createdUser);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถเพิ่มผู้ใช้งานได้"));
    }
  };

  return (
    <DialogCard
      title="เพิ่มผู้ใช้งาน"
      description="สร้างบัญชีใหม่และกำหนดบทบาทเริ่มต้น"
      icon={<UserPlus aria-hidden="true" size={21} />}
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <div className="grid max-h-[65vh] gap-4 overflow-y-auto p-5 sm:grid-cols-2 sm:p-6">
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
          <FormField
            label="ชื่อผู้ใช้งาน"
            error={errors.username?.message}
          >
            <input
              autoCapitalize="none"
              className={inputClass(Boolean(errors.username))}
              {...register("username")}
            />
          </FormField>
          <FormField label="อีเมล" error={errors.email?.message}>
            <input
              type="email"
              className={inputClass(Boolean(errors.email))}
              {...register("email")}
            />
          </FormField>
          <FormField
            label="เบอร์โทรศัพท์"
            error={errors.phone?.message}
          >
            <input
              type="tel"
              placeholder="ไม่บังคับ"
              className={inputClass(Boolean(errors.phone))}
              {...register("phone")}
            />
          </FormField>
          <FormField label="บทบาท" error={errors.role?.message}>
            <select
              className={inputClass(Boolean(errors.role))}
              {...register("role")}
            >
              <option value="USER">สมาชิก</option>
              <option value="ADMIN">แอดมิน</option>
            </select>
          </FormField>
          <FormField label="รหัสผ่าน" error={errors.password?.message}>
            <PasswordInput
              visible={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              hasError={Boolean(errors.password)}
              autoComplete="new-password"
              {...register("password")}
            />
          </FormField>
          <FormField
            label="ยืนยันรหัสผ่าน"
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              visible={showConfirmPassword}
              onToggle={() =>
                setShowConfirmPassword((current) => !current)
              }
              hasError={Boolean(errors.confirmPassword)}
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
          </FormField>
          <p className="text-xs leading-5 text-slate-500 sm:col-span-2">
            รหัสผ่านอย่างน้อย 8 ตัว และต้องมีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข และอักขระพิเศษ
          </p>
        </div>
        <DialogFooter
          submitLabel="เพิ่มผู้ใช้งาน"
          isSubmitting={isSubmitting}
          onClose={onClose}
        />
      </form>
    </DialogCard>
  );
}

export function ResetUserPasswordDialog({
  user,
  onClose,
  onSaved,
}: UserDialogProps & { onSaved: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  useDialogBehavior(onClose, isSubmitting);

  const submit = async (values: ResetPasswordValues) => {
    try {
      await adminUserService.resetPassword(user.id, values);
      toast.success("ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว");
      onSaved();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถตั้งรหัสผ่านใหม่ได้"));
    }
  };

  return (
    <DialogCard
      title="ตั้งรหัสผ่านใหม่"
      description={`${user.name} · ${user.username}`}
      icon={<KeyRound aria-hidden="true" size={21} />}
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <FormField
            label="รหัสผ่านใหม่"
            error={errors.newPassword?.message}
          >
            <PasswordInput
              visible={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              hasError={Boolean(errors.newPassword)}
              autoComplete="new-password"
              {...register("newPassword")}
            />
          </FormField>
          <FormField
            label="ยืนยันรหัสผ่านใหม่"
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              visible={showConfirmPassword}
              onToggle={() =>
                setShowConfirmPassword((current) => !current)
              }
              hasError={Boolean(errors.confirmPassword)}
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
          </FormField>
          <p className="text-xs leading-5 text-slate-500 sm:col-span-2">
            รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร หลังบันทึกผู้ใช้ต้องใช้รหัสผ่านใหม่นี้ในการเข้าสู่ระบบ
          </p>
        </div>
        <DialogFooter
          submitLabel="ตั้งรหัสผ่านใหม่"
          isSubmitting={isSubmitting}
          onClose={onClose}
        />
      </form>
    </DialogCard>
  );
}

function DialogCard({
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
        aria-labelledby="admin-user-dialog-title"
        className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              {icon}
            </span>
            <div>
              <h2
                id="admin-user-dialog-title"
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
  submitLabel,
  isSubmitting,
  onClose,
}: {
  submitLabel: string;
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
        {isSubmitting ? "กำลังบันทึก..." : submitLabel}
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

function PasswordInput({
  visible,
  onToggle,
  hasError,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  visible: boolean;
  onToggle: () => void;
  hasError: boolean;
}) {
  return (
    <span className="relative block">
      <input
        {...inputProps}
        type={visible ? "text" : "password"}
        className={`${inputClass(hasError)} pr-11`}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
        title={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
      >
        {visible ? (
          <EyeOff aria-hidden="true" size={18} />
        ) : (
          <Eye aria-hidden="true" size={18} />
        )}
      </button>
    </span>
  );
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
