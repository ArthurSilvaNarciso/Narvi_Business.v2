import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Clara } from "@/components/Clara";
import { sessao } from "@/lib/auth/session";
import { empresa } from "@/lib/lgpd";
import { FaleConosco } from "./form";

export const metadata = { title: "Central de ajuda" };
export const dynamic = "force-dynamic";

const PERGUNTAS: [string, string][] = [
  ["Como a Clara liga?", "Pelo app, no celular da pessoa. Na hora marcada o celular toca; ela toca em Atender e conversa falando. Não usa linha telefônica."],
  ["O celular não tocou. E agora?", "Abra o link de ativação de novo no celular dela e toque em Ativar as ligações. No iPhone, precisa estar adicionado à Tela de Início. Em Ajustes → Ligação no celular dá para testar."],
  ["Ela não quer mais as ligações.", "Ela mesma pode tocar em Agora não no celular dela, ou você remove o celular em Ajustes. A Clara para na hora."],
  ["Como cancelo?", "Ajustes → Plano e pagamento → Cancelar assinatura. Sem multa. Até 7 dias depois de pagar, devolvemos 100%."],
  ["Quem vê as conversas?", "Só a sua conta. Familiares que você convidar veem os resumos, não a conversa inteira. Ninguém da Narvi lê as conversas sem um pedido seu."],
  ["Como baixo ou apago os dados?", "Ajustes → Privacidade e dados. Dá para baixar tudo ou apagar a conta, que apaga os dados na hora."],
  ["A Clara substitui o médico?", "Não. Ela faz companhia e acompanha. Em emergência, ligue 192 (SAMU)."],
];

export default async function Ajuda({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const s = await sessao();
  const pedidos = s ? await s.store.atendimentos() : [];
  const { tipo } = await searchParams;
  const e = empresa();
  return (
    <main className="mx-auto min-h-dvh max-w-[560px] px-4 pb-16 safe-t">
      <header className="flex h-14 items-center">
        <Link href={s ? "/app/ajustes" : "/"} className="flex items-center gap-1 text-[16px] font-semibold text-brand"><ChevronLeft className="size-5" /> Voltar</Link>
      </header>
      <div className="flex items-end gap-3 px-1 pt-2">
        <Clara size={64} />
        <h1 className="font-display mb-1 text-[38px] leading-[1] font-[780]">Como posso ajudar?</h1>
      </div>

      <section className="mt-7" aria-labelledby="faq">
        <h2 id="faq" className="font-display mb-2.5 px-1 text-[22px] font-[720]">Perguntas comuns</h2>
        <div className="overflow-hidden rounded-[22px] bg-surface">
          {PERGUNTAS.map(([p, r]) => (
            <details key={p} className="group border-sep [&:not(:first-child)]:border-t">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[16px] font-semibold">
                {p}
                <span className="text-[20px] leading-none text-label-3 transition group-open:rotate-45">+</span>
              </summary>
              <p className="px-5 pb-4 text-[15px] leading-relaxed text-label-2">{r}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="fale">
        <h2 id="fale" className="font-display mb-2.5 px-1 text-[22px] font-[720]">Fale com a gente</h2>
        <FaleConosco logado={Boolean(s)} tipoInicial={tipo} />
      </section>

      {pedidos.length > 0 && (
        <section className="mt-8" aria-labelledby="pedidos">
          <h2 id="pedidos" className="font-display mb-2.5 px-1 text-[22px] font-[720]">Seus pedidos</h2>
          <ul className="overflow-hidden rounded-[22px] bg-surface">
            {pedidos.map((p) => (
              <li key={p.id} className="border-sep px-5 py-4 [&:not(:first-child)]:border-t">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="num font-semibold">{p.protocolo}</span>
                  <span className={`rounded-full px-2.5 py-0.5 font-semibold ${p.status === "aberto" ? "bg-warn-soft text-warn" : "bg-brand-soft text-brand-ink-soft"}`}>{p.status === "aberto" ? "Em análise" : p.status === "respondido" ? "Respondido" : "Fechado"}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[15px] text-label-2">{p.mensagem}</p>
                {p.resposta && <p className="mt-2 rounded-[14px] bg-surface-2 px-3 py-2 text-[15px]"><b>Resposta:</b> {p.resposta}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-10 px-1 text-[13px] leading-relaxed text-label-3">
        {e.razao}{e.cnpj ? ` · CNPJ ${e.cnpj}` : ""}{e.endereco ? ` · ${e.endereco}` : ""} · {e.email}
        <br />Emergência: 192 (SAMU).
      </p>
    </main>
  );
}
