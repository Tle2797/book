"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  KeyRound,
  LibraryBig,
  LoaderCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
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
    <main className="relative min-h-screen overflow-hidden bg-[#edf3fa] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div
        aria-hidden="true"
        className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-indigo-200/30 blur-3xl"
      />

      <section className="relative mx-auto grid min-h-[calc(100vh-2.5rem)] w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] sm:min-h-[calc(100vh-4rem)] lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden overflow-hidden bg-[#071a38] p-10 text-white lg:flex lg:flex-col xl:p-12">
          <div
            aria-hidden="true"
            className="absolute -right-28 -top-28 h-80 w-80 rounded-full border-[70px] border-blue-500/10"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-blue-500/10 blur-2xl"
          />

          <div className="relative flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500 shadow-lg shadow-blue-950/30">
              <BookOpen aria-hidden="true" size={25} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">Library MS</p>
              <p className="text-xs text-blue-200">ระบบห้องสมุดออนไลน์</p>
            </div>
          </div>

          <div className="relative my-auto py-14">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1.5 text-xs font-medium text-blue-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              ระบบพร้อมให้บริการ
            </div>
            <h1 className="max-w-md text-4xl font-bold leading-[1.25] tracking-tight xl:text-[2.75rem]">
              จัดการทุกการอ่าน
              <span className="block text-blue-300">ได้ง่ายในที่เดียว</span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-slate-300">
              ค้นหา ยืม จอง และติดตามสถานะหนังสือได้อย่างเป็นระบบ
              พร้อมข้อมูลที่อัปเดตตลอดเวลา
            </p>

            <div className="mt-9 space-y-4">
              {[
                {
                  icon: Search,
                  title: "ค้นหาหนังสือได้รวดเร็ว",
                  detail: "ค้นหาจากชื่อ ผู้แต่ง หมวดหมู่ หรือ ISBN",
                },
                {
                  icon: Clock3,
                  title: "ติดตามกำหนดคืนได้ชัดเจน",
                  detail: "ตรวจสอบสถานะการยืมและรายการจองได้ทุกเวลา",
                },
                {
                  icon: ShieldCheck,
                  title: "ข้อมูลบัญชีได้รับการดูแล",
                  detail: "ระบบแยกสิทธิ์สมาชิกและผู้ดูแลอย่างเหมาะสม",
                },
              ].map(({ icon: Icon, title, detail }) => (
                <div className="flex items-start gap-3.5" key={title}>
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-200">
                    <Icon aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-400">
                      {detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2
              aria-hidden="true"
              className="text-emerald-400"
              size={16}
            />
            ระบบยืม–คืนหนังสือที่ใช้งานง่ายและเชื่อถือได้
          </div>
        </aside>

        <div className="flex items-center justify-center px-5 py-8 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-md">
            <div className="mb-9 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-200">
                <BookOpen aria-hidden="true" size={23} />
              </div>
              <div>
                <p className="font-bold tracking-tight text-slate-950">
                  Library MS
                </p>
                <p className="text-xs text-slate-500">ระบบห้องสมุดออนไลน์</p>
              </div>
            </div>

            <div className="mb-8">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <LibraryBig aria-hidden="true" size={24} />
              </div>
              <p className="text-sm font-semibold text-blue-700">
                ยินดีต้อนรับกลับมา
              </p>
              <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-950">
                เข้าสู่ระบบ
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                ใช้ชื่อผู้ใช้และรหัสผ่านของคุณเพื่อเข้าใช้งานระบบห้องสมุด
              </p>
            </div>

            <form
              className="space-y-5"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-slate-800"
                  htmlFor="username"
                >
                  ชื่อผู้ใช้
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby={
                    errors.username ? "username-error" : undefined
                  }
                  placeholder="กรอกชื่อผู้ใช้"
                  className={`h-12 w-full rounded-xl border bg-slate-50/70 px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-4 ${
                    errors.username
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                  }`}
                  {...register("username")}
                />
                {errors.username ? (
                  <p
                    className="mt-1.5 text-xs font-medium text-red-600"
                    id="username-error"
                  >
                    {errors.username.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-slate-800"
                  htmlFor="password"
                >
                  รหัสผ่าน
                </label>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  placeholder="กรอกรหัสผ่าน"
                  className="h-12 rounded-xl border-slate-200 bg-slate-50/70 px-4 hover:border-slate-300 focus:bg-white focus:ring-4"
                  error={errors.password?.message}
                  {...register("password")}
                />
                <div className="mt-3 flex justify-center">
                  <Link
                    href="/forgot-password"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
                  >
                    <KeyRound aria-hidden="true" size={14} />
                    ลืมรหัสผ่าน?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 hover:shadow-blue-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="animate-spin"
                      size={18}
                    />
                    กำลังเข้าสู่ระบบ...
                  </>
                ) : (
                  <>
                    เข้าสู่ระบบ
                    <ArrowRight
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                      size={18}
                    />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-center text-sm text-slate-600">
              ยังไม่มีบัญชี?{" "}
              <Link
                className="font-semibold text-blue-700 transition hover:text-blue-800 hover:underline"
                href="/register"
              >
                สมัครสมาชิก
              </Link>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck
                aria-hidden="true"
                className="text-emerald-600"
                size={15}
              />
              การเข้าสู่ระบบได้รับการปกป้องด้วยการเชื่อมต่อที่ปลอดภัย
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
