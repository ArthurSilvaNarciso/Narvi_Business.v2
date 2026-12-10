import Link from "next/link";
import { Clara } from "@/components/Clara";
import { TabBar } from "@/components/client";
import { exigirSessao } from "@/lib/auth/session";
import { isDemo } from "@/lib/env";
import { VERSAO_TERMOS } from "@/lib/lgpd";
import { aceitarNovosTermos } from "./actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { store } = await exigirSessao();
  const termos = (await store.consentimentos()).find((c) => c.tipo === "termos" && c.aceito);
  const precisaAceitar = termos && termos.versao !== VERSAO_TERMOS;
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-bg md:border-x md:border-sep">
      {isDemo && <div className="print:hidden bg-surface-2 px-4 py-1.5 text-center text-[12px] text-label-2 safe-t">Modo demonstração</div>}
      {precisaAceitar ? (
        // Termos mudaram: novo aceite antes de continuar (LGPD art. 8º, §6º)
        <main className="flex min-h-[80dvh] flex-col justify-center px-6">
          <Clara size={64} />
          <h1 className="font-display mt-5 text-[36px] leading-[1.02] font-[780]">Atualizamos nossos termos</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-label-2">
            Leia os <Link href="/termos" className="font-semibold text-brand underline">Termos de Uso</Link> e a{" "}
            <Link href="/privacidade" className="font-semibold text-brand underline">Política de Privacidade</Link>. Se não concordar, você pode cancelar sem custo.
          </p>
          <form action={aceitarNovosTermos} className="mt-6">
            <button className="toque h-12 w-full rounded-full bg-brand text-[16px] font-semibold text-brand-ink">Li e concordo</button>
          </form>
          <Link href="/ajuda?tipo=cancelamento" className="mt-3 text-center text-[15px] font-semibold text-label-2">Prefiro cancelar</Link>
        </main>
      ) : (
        <>
          <div className="pb-28">{children}</div>
          <TabBar />
        </>
      )}
    </div>
  );
}
