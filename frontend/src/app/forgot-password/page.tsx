"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { PasswordInput } from "@/components/forms/password-input";
import { getApiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";

const emailSchema = z.object({
  email: z.email("รูปแบบอีเมลไม่ถูกต้อง"),
});

const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "กรุณากรอกรหัส OTP ตัวเลข 6 หลัก"),
});

const passwordSchema = z
  .object({
    newPassword: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
    confirmPassword: z.string().min(6, "กรุณายืนยันรหัสผ่าน"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน",
  });

type EmailValues = z.infer<typeof emailSchema>;
type OtpValues = z.infer<typeof otpSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;
type Step = "email" | "otp" | "password" | "complete";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(60);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });
  const otpForm = useForm<OtpValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (step !== "otp" || otpSecondsLeft <= 0) return;
    const timeoutId = window.setTimeout(() => {
      setOtpSecondsLeft((current) => Math.max(0, current - 1));
    }, 1_000);
    return () => window.clearTimeout(timeoutId);
  }, [otpSecondsLeft, step]);

  const requestOtp = async (values: EmailValues) => {
    try {
      const normalizedEmail = values.email.trim().toLowerCase();
      const response = await authService.forgotPassword(normalizedEmail);
      setEmail(normalizedEmail);
      setOtpSecondsLeft(response.expiresIn);
      otpForm.reset();
      setStep("otp");
      toast.success(response.message);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถส่งรหัส OTP ได้"));
    }
  };

  const verifyOtp = async (values: OtpValues) => {
    if (otpSecondsLeft <= 0) {
      toast.error("รหัส OTP หมดอายุแล้ว กรุณาส่งรหัสใหม่");
      return;
    }
    try {
      const response = await authService.verifyPasswordResetOtp(
        email,
        values.otp,
      );
      setResetToken(response.resetToken);
      passwordForm.reset();
      setStep("password");
      toast.success("ยืนยันรหัส OTP สำเร็จ");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถยืนยันรหัส OTP ได้"));
    }
  };

  const resetPassword = async (values: PasswordValues) => {
    try {
      const response = await authService.resetPassword({
        token: resetToken,
        ...values,
      });
      setResetToken("");
      setStep("complete");
      toast.success(response.message);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "ไม่สามารถตั้งรหัสผ่านใหม่ได้"),
      );
    }
  };

  const resendOtp = async () => {
    setIsResending(true);
    try {
      const response = await authService.forgotPassword(email);
      otpForm.reset();
      setOtpSecondsLeft(response.expiresIn);
      toast.success(response.message);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "ไม่สามารถส่งรหัส OTP ใหม่ได้"));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthCard
      title={stepTitle[step]}
      description={stepDescription[step]}
      centeredHeader
      headerIcon={<KeyRound aria-hidden="true" size={22} />}
      footer={
        step === "complete" ? null : (
          <Link
            href="/login"
            className="font-medium text-blue-700 hover:underline"
          >
            กลับไปหน้าเข้าสู่ระบบ
          </Link>
        )
      }
    >
      {step !== "complete" ? <StepIndicator step={step} /> : null}

      {step === "email" ? (
        <form
          onSubmit={emailForm.handleSubmit(requestOtp)}
          className="space-y-5"
        >
          <FormField
            label="อีเมลที่ลงทะเบียน"
            error={emailForm.formState.errors.email?.message}
          >
            <span className="relative block">
              <Mail
                aria-hidden="true"
                className="absolute left-3 top-3 text-slate-400"
                size={18}
              />
              <input
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                {...emailForm.register("email")}
                className={`${inputClass} pl-10`}
              />
            </span>
          </FormField>
          <PrimaryButton
            loading={emailForm.formState.isSubmitting}
            loadingText="กำลังส่ง..."
          >
            ส่งรหัส OTP
          </PrimaryButton>
        </form>
      ) : null}

      {step === "otp" ? (
        <form
          onSubmit={otpForm.handleSubmit(verifyOtp)}
          className="space-y-5"
        >
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-center">
            <p className="text-xs text-blue-700">ส่งรหัส OTP ไปที่</p>
            <p className="mt-1 break-all text-sm font-semibold text-blue-950">
              {maskEmail(email)}
            </p>
          </div>
          <FormField
            label="รหัส OTP"
            error={otpForm.formState.errors.otp?.message}
          >
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              {...otpForm.register("otp", {
                onChange: (event) => {
                  event.target.value = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);
                },
              })}
              className={`${inputClass} text-center text-xl font-bold tracking-[0.45em]`}
            />
          </FormField>
          <OtpCountdown secondsLeft={otpSecondsLeft} />
          <PrimaryButton
            loading={otpForm.formState.isSubmitting}
            loadingText="กำลังตรวจสอบ..."
            disabled={otpSecondsLeft <= 0}
          >
            ยืนยันรหัส OTP
          </PrimaryButton>
          <div className="flex items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setResetToken("");
              }}
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-950"
            >
              <ArrowLeft aria-hidden="true" size={14} />
              แก้ไขอีเมล
            </button>
            <button
              type="button"
              disabled={isResending}
              onClick={() => void resendOtp()}
              className="font-semibold text-blue-700 hover:underline disabled:opacity-50"
            >
              {isResending ? "กำลังส่ง..." : "ส่งรหัสใหม่"}
            </button>
          </div>
        </form>
      ) : null}

      {step === "password" ? (
        <form
          onSubmit={passwordForm.handleSubmit(resetPassword)}
          className="space-y-5"
        >
          <FormField label="รหัสผ่านใหม่">
            <PasswordInput
              autoComplete="new-password"
              placeholder="รหัสผ่านใหม่"
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register("newPassword")}
            />
          </FormField>
          <FormField label="ยืนยันรหัสผ่านใหม่">
            <PasswordInput
              autoComplete="new-password"
              placeholder="ยืนยันรหัสผ่านใหม่"
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register("confirmPassword")}
            />
          </FormField>
          <PrimaryButton
            loading={passwordForm.formState.isSubmitting}
            loadingText="กำลังบันทึก..."
          >
            ตั้งรหัสผ่านใหม่
          </PrimaryButton>
        </form>
      ) : null}

      {step === "complete" ? (
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 aria-hidden="true" size={34} />
          </span>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว สามารถใช้รหัสผ่านใหม่เข้าสู่ระบบได้ทันที
          </p>
          <Link
            href="/login"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700"
          >
            ไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      ) : null}
    </AuthCard>
  );
}

function StepIndicator({ step }: { step: Exclude<Step, "complete"> }) {
  const current = step === "email" ? 1 : step === "otp" ? 2 : 3;
  const steps = [
    { label: "อีเมล", icon: Mail },
    { label: "OTP", icon: ShieldCheck },
    { label: "รหัสผ่าน", icon: KeyRound },
  ];

  return (
    <div className="mb-6 grid grid-cols-3 gap-2" aria-label={`ขั้นตอนที่ ${current}`}>
      {steps.map(({ label, icon: Icon }, index) => {
        const number = index + 1;
        const complete = number < current;
        const active = number === current;
        return (
          <div key={label} className="text-center">
            <span
              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold ${
                complete
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              {complete ? (
                <Check aria-hidden="true" size={16} />
              ) : (
                <Icon aria-hidden="true" size={16} />
              )}
            </span>
            <span
              className={`mt-1.5 block text-[11px] font-medium ${
                active ? "text-blue-700" : "text-slate-500"
              }`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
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

function PrimaryButton({
  loading,
  loadingText,
  disabled = false,
  children,
}: {
  loading: boolean;
  loadingText: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="h-11 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
    >
      {loading ? loadingText : children}
    </button>
  );
}

function OtpCountdown({ secondsLeft }: { secondsLeft: number }) {
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const time = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0",
  )}`;

  if (secondsLeft === 0) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center">
        <p className="text-sm font-semibold text-red-700">
          รหัส OTP หมดอายุแล้ว
        </p>
        <p className="mt-1 text-xs text-red-600">กรุณากดส่งรหัสใหม่</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
      <p className="text-xs text-slate-500">รหัส OTP จะหมดอายุใน</p>
      <p
        className={`mt-1 font-mono text-xl font-bold ${
          secondsLeft <= 15 ? "text-red-600" : "text-blue-700"
        }`}
      >
        {time}
      </p>
      <p className="mt-1 text-[11px] text-slate-500">
        กรอกผิดได้ไม่เกิน 5 ครั้ง
      </p>
    </div>
  );
}

function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-3 focus:ring-blue-100";

const stepTitle: Record<Step, string> = {
  email: "ลืมรหัสผ่าน",
  otp: "ยืนยันรหัส OTP",
  password: "ตั้งรหัสผ่านใหม่",
  complete: "ดำเนินการสำเร็จ",
};

const stepDescription: Record<Step, string> = {
  email: "กรอกอีเมลที่ลงทะเบียนเพื่อรับรหัส OTP",
  otp: "กรอกรหัสตัวเลข 6 หลักที่ได้รับทางอีเมล",
  password: "กำหนดรหัสผ่านใหม่สำหรับบัญชีของคุณ",
  complete: "รหัสผ่านของบัญชีได้รับการอัปเดตแล้ว",
};
