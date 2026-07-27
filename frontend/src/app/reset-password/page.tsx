"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { PasswordInput } from "@/components/forms/password-input";
import { getApiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";

const schema = z
  .object({
    newPassword: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
    confirmPassword: z.string().min(6, "กรุณายืนยันรหัสผ่าน"),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "รหัสผ่านไม่ตรงกัน",
  });

type FormValues = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="p-10 text-center">กำลังโหลด...</main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    if (!token) {
      toast.error("ไม่พบ Reset token");
      return;
    }
    try {
      const response = await authService.resetPassword({ token, ...values });
      toast.success(response.message);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "ไม่สามารถตั้งรหัสผ่านใหม่ได้"),
      );
    }
  };

  return (
    <AuthCard
      title="ตั้งรหัสผ่านใหม่"
      description="กำหนดรหัสผ่านใหม่สำหรับบัญชีของคุณ"
      footer={
        <Link href="/login" className="font-medium text-blue-700 hover:underline">
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
      }
    >
      {isSubmitSuccessful ? (
        <p className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
          ตั้งรหัสผ่านใหม่แล้ว สามารถกลับไปเข้าสู่ระบบได้
        </p>
      ) : null}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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
          disabled={isSubmitting || !token}
          className="h-11 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "กำลังบันทึก..." : "ตั้งรหัสผ่านใหม่"}
        </button>
      </form>
    </AuthCard>
  );
}
