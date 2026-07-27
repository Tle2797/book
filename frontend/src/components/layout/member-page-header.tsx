import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface MemberPageHeaderProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}

export function MemberPageHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
}: MemberPageHeaderProps) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <Icon aria-hidden="true" size={23} />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            {eyebrow}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            {title}
          </h1>
          <div className="mt-1 text-sm leading-6 text-slate-600">
            {description}
          </div>
        </div>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </section>
  );
}
