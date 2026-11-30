import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STATUS_META, TONE_TEXT, pctTone, type Tone } from "@/lib/format";
import type { Status } from "@/lib/types";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 animate-rise sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{eyebrow}</p>
        )}
        <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl dark:text-slate-100" data-testid="page-title">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-300">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const STAT_TONE: Record<Tone | "neutral", string> = {
  neutral: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
  ok: "bg-green-50 text-green-600 dark:bg-green-950 dark:text-green-300",
  warn: "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300",
  danger: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  testId,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ComponentType<{ className?: string }>;
  tone?: Tone | "neutral";
  testId: string;
}) {
  return (
    <div
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-transform duration-200 ease-out hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900"
      data-testid={testId}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
        <span className={cn("grid size-9 place-items-center rounded-xl", STAT_TONE[tone])}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-heading text-3xl font-semibold text-slate-900 dark:text-slate-100" data-testid={`${testId}-value`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function StatusPill({ status, testId }: { status: Status; testId?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", meta.pill)}
      data-testid={testId}
    >
      {meta.label}
    </span>
  );
}

export function PercentRing({ value, required, size = 84, testId }: { value: number; required: number; size?: number; testId?: string }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = pctTone(value, required);
  const color = tone === "danger" ? "#DC2626" : tone === "warn" ? "#D97706" : "#16A34A";
  const reqAngle = (required / 100) * 360 - 90;
  const rad = (reqAngle * Math.PI) / 180;
  const cx = size / 2;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} data-testid={testId}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-slate-100 dark:text-slate-800" />
        <circle
          cx={cx}
          cy={cx}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (Math.min(value, 100) / 100) * c}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      {/* required-percentage tick */}
      <span
        className="absolute size-1.5 rounded-full bg-slate-900 dark:bg-slate-100"
        style={{ left: cx + r * Math.cos(rad) - 3, top: cx + r * Math.sin(rad) - 3 }}
      />
      <div className="absolute inset-0 grid place-items-center">
        <span className={cn("font-mono text-sm font-semibold", TONE_TEXT[tone])}>{Math.round(value)}%</span>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  testId,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  testId?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700" data-testid={testId}>
      <span className="mb-3 grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800">
        <Icon className="size-5" />
      </span>
      <p className="font-heading font-semibold text-slate-900 dark:text-slate-100">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    </div>
  );
}

export function Panel({ title, action, children, className, testId }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; testId?: string }) {
  return (
    <section
      className={cn("rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900", className)}
      data-testid={testId}
    >
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          {title && <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
