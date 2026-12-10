import { Phone } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { fmtHora, saudacao } from "@/lib/datas";
import { vapid } from "@/lib/push/enviar";
import { AtivarLigacoes } from "./ativar";

export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  link: "Este link não vale mais. Peça um link novo para a sua família.",
  tentativas: "Muitas tentativas seguidas. Espere um pouco e abra o link de novo.",
};

export default async function CelularDoIdoso({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const a = await aparelhoAtual();

  if (!a) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-5 px-8 text-center safe-t safe-b">
        <LogoMark size={64} />
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">Clara · Tododia</h1>
        {erro && ERROS[erro] && <p role="alert" className="rounded-[16px] bg-warn-soft px-4 py-3 text-[18px] text-warn">{ERROS[erro]}</p>}
        <p className="text-[19px] leading-relaxed text-label-2">Para a Clara ligar para este celular, abra aqui o link que a sua família mandou pelo WhatsApp.</p>
        <Link href="/" className="text-[15px] text-label-3 underline">Conhecer o Tododia</Link>
      </main>
    );
  }

  const [idoso, chave] = await Promise.all([a.store.idoso(), vapid().then((v) => v.publicKey)]);
  const nome = idoso ? nomeCurto(idoso) : "";

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pt-10 pb-8 safe-t safe-b">
      <div className="flex items-center gap-3">
        <LogoMark size={40} />
        <span className="text-[18px] font-semibold text-label-2">Clara</span>
      </div>

      <h1 className="mt-8 text-[34px] leading-[1.1] font-bold tracking-[-0.02em]">
        {saudacao()}{nome ? `, ${nome}` : ""}!
      </h1>
      <p className="mt-3 text-[21px] leading-snug text-label-2">
        A Clara liga para você todo dia{idoso ? <> às <b className="text-label">{fmtHora(idoso.horario)}</b></> : ""} para conversar um pouquinho.
      </p>

      <AtivarLigacoes chavePublica={chave} />

      <div className="mt-auto flex flex-col gap-4 pt-8">
        <Link href="/c/chamada" className="flex h-[68px] items-center justify-center gap-3 rounded-full bg-brand text-[21px] font-semibold text-brand-ink active:scale-[0.98]">
          <Phone className="size-7" /> Falar com a Clara agora
        </Link>
        <p className="text-center text-[16px] text-label-2">Em emergência, ligue <b className="text-label">192</b>.</p>
      </div>
    </main>
  );
}
