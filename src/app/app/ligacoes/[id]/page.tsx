import { AlertTriangle } from "lucide-react";
import { notFound } from "next/navigation";
import { Clara } from "@/components/Clara";
import { NavBar, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { horaBR, rotuloDia } from "@/lib/datas";

export const metadata = { title: "Ligação" };
const NIVEL = { ok: ["Tudo bem", "ok"], warn: ["Atenção", "warn"], urg: ["Urgente", "urg"] } as const;

export default async function Detalhe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { store } = await exigirSessao();
  const [l, idoso] = await Promise.all([store.ligacao(id), store.idoso()]);
  if (!l) notFound();
  const nome = idoso?.apelido || idoso?.nome.split(" ")[0] || "Ela";
  const quando = new Date(l.inicio);
  return (
    <div className="enter">
      <NavBar back="/app/ligacoes" title={`${["Hoje", "Ontem"].includes(rotuloDia(quando)) ? rotuloDia(quando) : new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short" }).format(quando).replace(".", "")}, ${horaBR(quando)}`} />
      <section className="mx-4 mt-2 overflow-hidden rounded-[26px] bg-surface">
        <div className={`flex items-end justify-between gap-3 px-5 pt-4 pb-4 ${l.status === "nao_atendeu" || l.nivel === "warn" ? "bg-warn-soft text-warn" : l.nivel === "urg" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-ink-soft"}`}>
          <div>
            <p className="text-[14px] font-semibold text-label-2">{l.teste ? "Ligação de teste" : "Ligação"}</p>
            <p className="font-display text-[34px] leading-none font-[780]">{l.status === "nao_atendeu" ? "Não atendeu" : NIVEL[l.nivel][0]}</p>
          </div>
          <p className="num pb-0.5 text-[15px] font-semibold">{l.status === "nao_atendeu" ? "3 tentativas" : `${Math.max(1, Math.round(l.duracao_seg / 60))} min`}</p>
        </div>
        <div className="p-5">
          {l.nivel !== "ok" && l.motivo && (
            <p className="mb-3 flex items-start gap-2 text-[16px] font-semibold">
              <AlertTriangle className={`mt-0.5 size-5 shrink-0 ${l.nivel === "urg" ? "text-danger" : "text-warn"}`} />
              <span>{l.motivo}<span className="block text-[14px] font-normal text-label-2">{l.nivel === "urg" ? "Em emergência, ligue 192 (SAMU)." : `Vale ligar para ${nome} hoje.`}</span></span>
            </p>
          )}
          <p className="text-[18px] leading-[1.45]">{l.resumo}</p>
          <dl className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-[16px] bg-surface-2 p-3">
              <dt className="text-[13px] text-label-2">Humor</dt>
              <dd className="font-display text-[20px] font-[720] capitalize">{l.humor}</dd>
            </div>
            <div className="rounded-[16px] bg-surface-2 p-3">
              <dt className="text-[13px] text-label-2">Remédio</dt>
              <dd className="font-display text-[20px] font-[720]">{l.remedio}</dd>
            </div>
          </dl>
        </div>
      </section>
      {l.transcricao?.length > 0 && (
        <>
          <SectionLabel>Conversa</SectionLabel>
          <ol className="flex flex-col gap-2 px-4">
            {l.transcricao.map((f, i) => (
              <li key={i} className={`flex max-w-[88%] items-end gap-2 ${f.quem === "clara" ? "self-start" : "self-end"}`}>
                {f.quem === "clara" && <Clara size={26} className={l.transcricao[i + 1]?.quem === "clara" ? "invisible" : ""} />}
                <span className={`rounded-[20px] px-4 py-2.5 text-[16.5px] leading-snug ${f.quem === "clara" ? "rounded-bl-[6px] bg-surface" : "rounded-br-[6px] bg-brand-deep text-white"}`}>
                  <span className="sr-only">{f.quem === "clara" ? "Clara: " : `${nome}: `}</span>
                  {f.texto}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
