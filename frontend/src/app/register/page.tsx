"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  LibraryBig,
  LoaderCircle,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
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
    <main className="relative min-h-screen overflow-hidden bg-[#edf3fa] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div
        aria-hidden="true"
        className="absolute -left-24 top-12 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-indigo-200/30 blur-3xl"
      />

      <section className="relative mx-auto grid min-h-[calc(100vh-2.5rem)] w-full max-w-7xl overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] sm:min-h-[calc(100vh-4rem)] lg:grid-cols-[0.78fr_1.22fr]">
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

          <div className="relative my-auto py-12">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1.5 text-xs font-medium text-blue-100">
              <UserPlus aria-hidden="true" size={14} />
              เปิดบัญชีสมาชิกใหม่
            </div>
            <h1 className="max-w-md text-4xl font-bold leading-[1.25] tracking-tight">
              เริ่มต้นใช้งาน
              <span className="block text-blue-300">ห้องสมุดได้ในไม่กี่ขั้นตอน</span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-slate-300">
              สมัครสมาชิกเพื่อค้นหา ยืม จอง และติดตามหนังสือของคุณได้จากทุกที่
            </p>

            <div className="mt-9 space-y-4">
              {[
                "ค้นหาและตรวจสอบหนังสือว่างได้ทันที",
                "ติดตามรายการยืมและกำหนดคืนได้ชัดเจน",
                "รับการแจ้งเตือนสำคัญจากห้องสมุด",
              ].map((item) => (
                <div className="flex items-center gap-3" key={item}>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                    <CheckCircle2 aria-hidden="true" size={17} />
                  </div>
                  <p className="text-sm text-slate-200">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck
              aria-hidden="true"
              className="text-emerald-400"
              size={16}
            />
            ข้อมูลของคุณได้รับการจัดเก็บอย่างเหมาะสม
          </div>
        </aside>

        <div className="flex items-center justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-2xl">
            <div className="mb-7 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 lg:hidden">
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
              <Link
                href="/login"
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
              >
                <ArrowLeft aria-hidden="true" size={15} />
                กลับหน้าเข้าสู่ระบบ
              </Link>
            </div>

            <div className="mb-7">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <LibraryBig aria-hidden="true" size={24} />
              </div>
              <p className="text-sm font-semibold text-blue-700">
                สำหรับสมาชิกใหม่
              </p>
              <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-950">
                สร้างบัญชีสมาชิก
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                กรอกข้อมูลให้ครบถ้วนเพื่อเริ่มใช้งานระบบห้องสมุด
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <UserPlus aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      ข้อมูลสมาชิก
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      ใช้สำหรับระบุตัวตนและติดต่อเกี่ยวกับการยืมหนังสือ
                    </p>
                  </div>
                </div>

                <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                  <div>
                    <label
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                      htmlFor="name"
                    >
                      ชื่อ-นามสกุล
                    </label>
                    <input
                      id="name"
                      autoComplete="name"
                      autoFocus
                      placeholder="กรอกชื่อและนามสกุล"
                      aria-invalid={Boolean(errors.name)}
                      className={`h-12 w-full rounded-xl border bg-slate-50/70 px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-4 ${
                        errors.name
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                      {...register("name")}
                    />
                    {errors.name ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.name.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                      htmlFor="username"
                    >
                      ชื่อผู้ใช้
                    </label>
                    <input
                      id="username"
                      type="text"
                      autoComplete="username"
                      placeholder="เช่น somchai_01"
                      aria-invalid={Boolean(errors.username)}
                      className={`h-12 w-full rounded-xl border bg-slate-50/70 px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-4 ${
                        errors.username
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                      {...register("username")}
                    />
                    {errors.username ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.username.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                      htmlFor="email"
                    >
                      อีเมล
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      aria-invalid={Boolean(errors.email)}
                      className={`h-12 w-full rounded-xl border bg-slate-50/70 px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-4 ${
                        errors.email
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                      {...register("email")}
                    />
                    {errors.email ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.email.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                      htmlFor="phone"
                    >
                      เบอร์โทรศัพท์{" "}
                      <span className="font-normal text-slate-400">
                        (ไม่บังคับ)
                      </span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="เช่น 0812345678"
                      aria-invalid={Boolean(errors.phone)}
                      className={`h-12 w-full rounded-xl border bg-slate-50/70 px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-4 ${
                        errors.phone
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                      {...register("phone")}
                    />
                    {errors.phone ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.phone.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="my-5 border-t border-slate-100" />

                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <ShieldCheck aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      ตั้งรหัสผ่าน
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      อย่างน้อย 8 ตัว พร้อมตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข
                      และอักขระพิเศษ
                    </p>
                  </div>
                </div>

                <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                  <div>
                    <label
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                      htmlFor="password"
                    >
                      รหัสผ่าน
                    </label>
                    <PasswordInput
                      id="password"
                      autoComplete="new-password"
                      placeholder="สร้างรหัสผ่าน"
                      className="h-12 rounded-xl border-slate-200 bg-slate-50/70 px-4 hover:border-slate-300 focus:bg-white focus:ring-4"
                      error={errors.password?.message}
                      {...register("password")}
                    />
                  </div>

                  <div>
                    <label
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                      htmlFor="confirmPassword"
                    >
                      ยืนยันรหัสผ่าน
                    </label>
                    <PasswordInput
                      id="confirmPassword"
                      autoComplete="new-password"
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      className="h-12 rounded-xl border-slate-200 bg-slate-50/70 px-4 hover:border-slate-300 focus:bg-white focus:ring-4"
                      error={errors.confirmPassword?.message}
                      {...register("confirmPassword")}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="group mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 hover:shadow-blue-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="animate-spin"
                      size={18}
                    />
                    กำลังสร้างบัญชี...
                  </>
                ) : (
                  <>
                    สมัครสมาชิก
                    <ArrowRight
                      aria-hidden="true"
                      className="transition group-hover:translate-x-0.5"
                      size={18}
                    />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              มีบัญชีอยู่แล้ว?{" "}
              <Link
                className="font-semibold text-blue-700 transition hover:text-blue-800 hover:underline"
                href="/login"
              >
                เข้าสู่ระบบ
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
