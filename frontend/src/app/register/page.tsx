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
import { authService } from "@/services/auth.service";

const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร")
      .max(120),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร")
      .max(30, "ชื่อผู้ใช้ต้องไม่เกิน 30 ตัวอักษร")
      .regex(
        /^[a-z0-9_]+$/,
        "ใช้ได้เฉพาะตัวอักษรอังกฤษพิมพ์เล็ก ตัวเลข และ _",
      ),
    email: z.string().trim().email("กรุณากรอกอีเมลให้ถูกต้อง"),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^[0-9+\-()\s]{7,30}$/.test(value),
        "กรุณากรอกหมายเลขโทรศัพท์ให้ถูกต้อง",
      ),
    password: z
      .string()
      .min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร")
      .max(72)
      .regex(
        passwordPattern,
        "ต้องมีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข และอักขระพิเศษ",
      ),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await authService.register({
        ...values,
        phone: values.phone || undefined,
      });
      toast.success("สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ");
      router.push("/login");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถสมัครสมาชิกได้"));
    }
  };

  return (
    <AuthCard
      title="สมัครสมาชิก"
      description="สร้างบัญชีสมาชิกสำหรับใช้งานระบบห้องสมุด"
      footer={
        <>
          มีบัญชีอยู่แล้ว?{" "}
          <Link
            className="font-medium text-blue-700 hover:underline"
            href="/login"
          >
            เข้าสู่ระบบ
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label
            className="mb-1.5 block text-sm font-medium text-slate-800"
            htmlFor="name"
          >
            ชื่อ-นามสกุล
          </label>
          <input
            id="name"
            autoComplete="name"
            className={`h-11 w-full rounded-lg border px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
              errors.name ? "border-red-400" : "border-slate-300"
            }`}
            {...register("name")}
          />
          {errors.name ? (
            <p className="mt-1.5 text-xs text-red-600">
              {errors.name.message}
            </p>
          ) : null}
        </div>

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
            placeholder="เช่น somchai_01"
            className={`h-11 w-full rounded-lg border px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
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
            htmlFor="email"
          >
            อีเมล
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={`h-11 w-full rounded-lg border px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
              errors.email ? "border-red-400" : "border-slate-300"
            }`}
            {...register("email")}
          />
          {errors.email ? (
            <p className="mt-1.5 text-xs text-red-600">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-medium text-slate-800"
            htmlFor="phone"
          >
            เบอร์โทรศัพท์{" "}
            <span className="font-normal text-slate-400">(ไม่บังคับ)</span>
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            className={`h-11 w-full rounded-lg border px-3 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100 ${
              errors.phone ? "border-red-400" : "border-slate-300"
            }`}
            {...register("phone")}
          />
          {errors.phone ? (
            <p className="mt-1.5 text-xs text-red-600">
              {errors.phone.message}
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
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-medium text-slate-800"
            htmlFor="confirmPassword"
          >
            ยืนยันรหัสผ่าน
          </label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "กำลังสมัครสมาชิก..." : "สมัครสมาชิก"}
        </button>
      </form>
    </AuthCard>
  );
}
