import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
  centeredHeader?: boolean;
  headerIcon?: ReactNode;
}

export function AuthCard({
  title,
  description,
  children,
  footer,
  centeredHeader = false,
  headerIcon,
}: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className={`mb-7 ${centeredHeader ? "text-center" : ""}`}>
          <div
            className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white ${
              centeredHeader ? "mx-auto" : ""
            }`}
          >
            {headerIcon ?? <BookOpen aria-hidden="true" size={22} />}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
            {title}
          </h1>
          <p
            className={`mt-2 text-sm leading-6 text-slate-600 ${
              centeredHeader ? "text-left" : ""
            }`}
          >
            {description}
          </p>
        </div>
        {children}
        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
          {footer}
        </div>
      </section>
    </main>
  );
}
