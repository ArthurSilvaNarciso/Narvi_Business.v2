import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { sessao } from "@/lib/auth/session";
import { isDemo } from "@/lib/env";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await sessao()) redirect("/app");
  return (
    <div className="min-h-dvh bg-[radial-gradient(120%_60%_at_100%_0%,var(--sol-soft),transparent_60%),radial-gradient(90%_50%_at_0%_100%,var(--brand-soft),transparent_60%)]">
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-5 safe-t">
      <div className="flex h-16 items-center">
        <Link href="/" aria-label="Tododia, início">
          <Logo />
        </Link>
      </div>
      <div className="enter flex-1 pt-4 pb-10">{children}</div>
      {isDemo && (
        <p className="pb-6 text-center text-[12px] text-label-3">Modo demonstração: dados ficam só neste servidor de teste.</p>
      )}
    </main>
    </div>
  );
}
