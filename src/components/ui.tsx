import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { COR_ICONE, type CorIcone } from "@/lib/periodo";

type BtnVar = "primary" | "secondary" | "plain" | "danger";
const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none";
const btnVar: Record<BtnVar, string> = {
  primary: "bg-brand text-brand-ink hover:brightness-105",
  secondary: "bg-surface text-label ring-1 ring-sep hover:bg-surface-2",
  plain: "text-brand hover:bg-brand-soft",
  danger: "bg-danger-soft text-danger hover:brightness-[0.98]",
};
const btnSize = { md: "h-12 px-5 text-[16px]", sm: "h-9 px-4 text-[14px]", lg: "h-14 px-6 text-[17px]" };

export function Button({ variant = "primary", size = "md", full, className, ...p }: ComponentProps<"button"> & { variant?: BtnVar; size?: keyof typeof btnSize; full?: boolean }) {
  return <button className={clsx(btnBase, btnVar[variant], btnSize[size], full && "w-full", className)} {...p} />;
}
export function ButtonLink({ variant = "primary", size = "md", full, className, ...p }: ComponentProps<typeof Link> & { variant?: BtnVar; size?: keyof typeof btnSize; full?: boolean }) {
  return <Link className={clsx(btnBase, btnVar[variant], btnSize[size], full && "w-full", className)} {...p} />;
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={clsx("rounded-[var(--radius-card)] bg-surface p-4", className)} {...p} />;
}

export function LargeTitle({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-end gap-3 px-5 pt-5 pb-4">
      <div className="flex-1">
        {subtitle && <p className="mb-0.5 text-[15px] text-label-2">{subtitle}</p>}
        <h1 className="font-display text-[40px] leading-[1] font-[760]">{title}</h1>
      </div>
      {right}
    </header>
  );
}

export function NavBar({ back, title, right }: { back: string; title: string; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex h-12 items-center gap-2 bg-bg/85 px-2 backdrop-blur-xl safe-t">
      <Link href={back} className="flex h-10 items-center gap-0.5 rounded-full px-2 text-[16px] font-medium text-brand" aria-label="Voltar">
        <ChevronRight className="size-5 rotate-180" />
        Voltar
      </Link>
      <h1 className="font-display flex-1 truncate text-center text-[19px] font-[700]">{title}</h1>
      <div className="w-[76px] text-right">{right}</div>
    </header>
  );
}

export function SectionLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-5 pt-7 pb-2.5">
      <h2 className="font-display text-[22px] leading-tight font-[700]">{children}</h2>
      {action}
    </div>
  );
}

export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("mx-4 overflow-hidden rounded-[var(--radius-card)] bg-surface", className)}>{children}</div>;
}

export function Row({ href, icon, title, detail, value, tone, cor = "brand", children }: { href?: string; icon?: ReactNode; title: ReactNode; detail?: ReactNode; value?: ReactNode; tone?: "danger"; cor?: CorIcone; children?: ReactNode }) {
  const inner = (
    <>
      {icon && <span className={clsx("grid size-10 shrink-0 place-items-center rounded-[12px]", COR_ICONE[tone === "danger" ? "danger" : cor])}>{icon}</span>}
      <span className="flex-1 py-3">
        <span className={clsx("block text-[16px]", tone === "danger" && "text-danger")}>{title}</span>
        {detail && <span className="mt-0.5 block truncate text-[14px] text-label-2">{detail}</span>}
      </span>
      {value && <span className="shrink-0 text-[15px] text-label-2">{value}</span>}
      {children}
      {href && <ChevronRight className="size-5 shrink-0 text-label-3" />}
    </>
  );
  const cls = "flex min-h-[52px] w-full items-center gap-3 px-4 text-left [&:not(:first-child)]:border-t [&:not(:first-child)]:border-sep";
  return href ? (
    <Link href={href} className={clsx(cls, "active:bg-surface-2")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

const tones = {
  ok: "bg-brand-soft text-brand-ink-soft",
  warn: "bg-warn-soft text-warn",
  urg: "bg-danger-soft text-danger",
  neutral: "bg-surface-2 text-label-2",
};
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={clsx("inline-flex h-6 items-center rounded-full px-2.5 text-[12.5px] font-semibold whitespace-nowrap", tones[tone])}>{children}</span>;
}

export function Field({ label, hint, error, className, ...p }: ComponentProps<"input"> & { label: string; hint?: string; error?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1.5 block text-[14px] font-medium text-label-2">{label}</span>
      <input
        className="h-12 w-full rounded-[14px] border border-sep bg-surface px-4 text-[16px] text-label outline-none placeholder:text-label-3 focus:border-brand focus:ring-4 focus:ring-brand/15"
        aria-invalid={error ? true : undefined}
        {...p}
      />
      {hint && !error && <span className="mt-1.5 block text-[13px] text-label-3">{hint}</span>}
      {error && <span className="mt-1.5 block text-[13px] text-danger">{error}</span>}
    </label>
  );
}

export function Notice({ tone = "neutral", title, children, icon }: { tone?: "neutral" | "warn" | "urg" | "ok"; title?: ReactNode; children?: ReactNode; icon?: ReactNode }) {
  const t = { neutral: "bg-surface text-label", warn: "bg-warn-soft text-label", urg: "bg-danger-soft text-label", ok: "bg-brand-soft text-label" }[tone];
  const ic = { neutral: "text-label-2", warn: "text-warn", urg: "text-danger", ok: "text-brand" }[tone];
  return (
    <div className={clsx("flex gap-3 rounded-[18px] p-4", t)} role={tone === "urg" ? "alert" : undefined}>
      {icon && <span className={clsx("mt-0.5 shrink-0", ic)}>{icon}</span>}
      <div className="flex-1 text-[15px]">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="mt-0.5 text-label-2">{children}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center">
      <span className="mb-4 grid size-14 place-items-center rounded-full bg-surface-2 text-label-2">{icon}</span>
      <p className="text-[17px] font-semibold">{title}</p>
      {children && <p className="mt-1 text-[15px] text-label-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function FormMessage({ estado }: { estado?: { erro?: string; ok?: string } }) {
  if (!estado?.erro && !estado?.ok) return null;
  return (
    <p role={estado.erro ? "alert" : "status"} className={clsx("rounded-[14px] px-4 py-3 text-[14px] font-medium", estado.erro ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-ink-soft")}>
      {estado.erro ?? estado.ok}
    </p>
  );
}
