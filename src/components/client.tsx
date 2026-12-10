"use client";

import clsx from "clsx";
import { BarChart3, House, Phone, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { startTransition, useActionState, type ComponentProps, type FormEvent } from "react";

/** Envia o formulário sem o "reset" automático do React 19: o que a pessoa digitou fica na tela se der erro. */
export function useAcao<S>(fn: (estado: S | undefined, fd: FormData) => Promise<S>) {
  const [estado, acao, pending] = useActionState<S | undefined, FormData>(fn, undefined);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => acao(fd));
  };
  return { estado, onSubmit, pending };
}

export function SubmitButton({ children, className, variant = "primary", pending: pend, ...p }: ComponentProps<"button"> & { variant?: "primary" | "danger" | "secondary"; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pend ?? status.pending;
  const v = { primary: "bg-brand text-brand-ink", danger: "bg-danger text-white", secondary: "bg-surface-2 text-label" }[variant];
  return (
    <button
      type="submit"
      disabled={pending || p.disabled}
      aria-busy={pending}
      className={clsx("inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold transition active:scale-[0.98] disabled:opacity-60", v, className)}
      {...p}
    >
      {pending ? <span className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-label="Enviando" /> : children}
    </button>
  );
}

const TABS = [
  { href: "/app", label: "Hoje", Icon: House },
  { href: "/app/ligacoes", label: "Ligações", Icon: Phone },
  { href: "/app/relatorio", label: "Relatório", Icon: BarChart3 },
  { href: "/app/ajustes", label: "Ajustes", Icon: Settings },
];

export function TabBar() {
  const path = usePathname();
  if (path.startsWith("/app/chamada") || path.startsWith("/app/boas-vindas")) return null;
  return (
    <nav aria-label="Navegação principal" className="print:hidden fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] px-4 safe-b">
      <ul className="grid grid-cols-4 rounded-[28px] bg-surface p-1.5 shadow-[0_0_0_1px_var(--sep),0_14px_34px_-14px_rgba(40,30,10,.35)]">
        {TABS.map(({ href, label, Icon }) => {
          const on = href === "/app" ? path === "/app" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined} className={clsx("toque flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-[22px] text-[12.5px] font-semibold transition-colors", on ? "bg-brand-soft text-brand-ink-soft" : "text-label-2")}>
                <Icon className="size-[22px]" strokeWidth={on ? 2.4 : 1.9} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
