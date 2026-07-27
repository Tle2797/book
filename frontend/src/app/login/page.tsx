"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { PasswordInput } from "@/components/forms/password-input";
import { getApiErrorMessage } from "@/lib/api";
import { setAccessToken } from "@/lib/auth-token";
import { authService } from "@/services/auth.service";

const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร")
    .max(30, "ชื่อผู้ใช้ต้องไม่เกิน 30 ตัวอักษร"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const response = await authService.login(values);
      setAccessToken(response.accessToken);
      toast.success(`ยินดีต้อนรับ ${response.user.name}`);
      router.push(
        response.user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard",
      );
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถเข้าสู่ระบบได้"));
    }
  };

  return (
    <AuthCard
      title="เข้าสู่ระบบ"
      description="กรอกชื่อผู้ใช้และรหัสผ่านเพื่อเข้าใช้งานระบบห้องสมุด"
      footer={
        <>
          ยังไม่มีบัญชี?{" "}
          <Link
            className="font-medium text-blue-700 hover:underline"
            href="/register"
          >
            สมัครสมาชิก
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label
            className="mb-1.5 block text-sm font-medium text-slate-800"
            htmlFor="username"
          >
            ชื่อผู้ใช้
          </label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="กรอกชื่อผู้ใช้"
            className={`h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
              errors.username ? "border-red-400" : "border-slate-300"
            }`}
            {...register("username")}
          />
          {errors.username ? (
            <p className="mt-1.5 text-xs text-red-600">
              {errors.username.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-medium text-slate-800"
            htmlFor="password"
          >
            รหัสผ่าน
          </label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="กรอกรหัสผ่าน"
            error={errors.password?.message}
            {...register("password")}
          />
          <div className="mt-2 text-right">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              ลืมรหัสผ่าน?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
        </button>
      </form>
    </AuthCard>
  );
}
