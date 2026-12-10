import { AlertTriangle } from "lucide-react";
import { notFound } from "next/navigation";
import { Badge, Card, NavBar, Notice, SectionLabel } from "@/components/ui";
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
      <NavBar back="/app/ligacoes" title={`${rotuloDia(quando)}, ${horaBR(quando)}`} />
      <div className="px-4 pt-2">
        <div className="mb-3 flex flex-wrap gap-2">
          <Badge tone={NIVEL[l.nivel][1]}>{NIVEL[l.nivel][0]}</Badge>
          <Badge>{l.status === "nao_atendeu" ? "Não atendeu" : `${Math.max(1, Math.round(l.duracao_seg / 60))} min de conversa`}</Badge>
          {l.teste && <Badge>ligação de teste</Badge>}
        </div>
        {l.nivel !== "ok" && l.motivo && (
          <div className="mb-3">
            <Notice tone={l.nivel === "urg" ? "urg" : "warn"} icon={<AlertTriangle className="size-5" />} title={l.motivo}>
              {l.nivel === "urg" ? "Em emergência, ligue 192 (SAMU)." : `Vale ligar para ${nome} hoje.`}
            </Notice>
          </div>
        )}
        <Card>
          <p className="text-[17px] leading-relaxed">{l.resumo}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-[14px] bg-surface-2 p-3">
              <dt className="text-[13px] text-label-2">Humor</dt>
              <dd className="text-[16px] font-semibold capitalize">{l.humor}</dd>
            </div>
            <div className="rounded-[14px] bg-surface-2 p-3">
              <dt className="text-[13px] text-label-2">Remédio</dt>
              <dd className="text-[16px] font-semibold">{l.remedio}</dd>
            </div>
          </dl>
        </Card>
      </div>
      {l.transcricao?.length > 0 && (
        <>
          <SectionLabel>Conversa</SectionLabel>
          <ol className="flex flex-col gap-2 px-4">
            {l.transcricao.map((f, i) => (
              <li key={i} className={`max-w-[85%] rounded-[18px] px-3.5 py-2.5 text-[15px] ${f.quem === "clara" ? "self-start rounded-bl-md bg-surface" : "self-end rounded-br-md bg-brand text-brand-ink"}`}>
                <span className="sr-only">{f.quem === "clara" ? "Clara: " : `${nome}: `}</span>
                {f.texto}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
