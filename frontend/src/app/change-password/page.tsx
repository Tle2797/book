"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PasswordInput } from "@/components/forms/password-input";
import { AppShell } from "@/components/layout/app-shell";
import { getApiErrorMessage } from "@/lib/api";
import { userService } from "@/services/user.service";

const schema = z
  .object({
    currentPassword: z.string().min(1, "กรุณากรอกรหัสผ่านปัจจุบัน"),
    newPassword: z.string().min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร"),
    confirmPassword: z.string().min(6, "กรุณายืนยันรหัสผ่าน"),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "รหัสผ่านใหม่ไม่ตรงกัน",
  });

type FormValues = z.infer<typeof schema>;

export default function ChangePasswordPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    try {
      const response = await userService.changePassword(values);
      toast.success(response.message);
      reset();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถเปลี่ยนรหัสผ่านได้"));
    }
  };

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">เปลี่ยนรหัสผ่าน</h1>
        <p className="mt-1 text-sm text-slate-600">
          ยืนยันรหัสผ่านปัจจุบันก่อนกำหนดรหัสผ่านใหม่
        </p>
      </div>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <PasswordInput
          placeholder="รหัสผ่านปัจจุบัน"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <PasswordInput
          placeholder="รหัสผ่านใหม่"
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <PasswordInput
          placeholder="ยืนยันรหัสผ่านใหม่"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <button
          disabled={isSubmitting}
          className="h-11 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "กำลังบันทึก..." : "เปลี่ยนรหัสผ่าน"}
        </button>
      </form>
    </AppShell>
  );
}
