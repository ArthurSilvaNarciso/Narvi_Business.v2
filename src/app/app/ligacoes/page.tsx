import { ChevronRight, Phone } from "lucide-react";
import Link from "next/link";
import { Badge, ButtonLink, Empty, LargeTitle } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, diaDoMes, diaSemanaBR, horaBR, rotuloDia } from "@/lib/datas";

const rotuloCurto = (d: Date) => { const r = rotuloDia(d); return r === "Hoje" || r === "Ontem" ? r.toLowerCase() : new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short" }).format(d).replace(".", ""); };
import type { Ligacao } from "@/lib/types";

export const metadata = { title: "Ligações" };

const FILTROS = [
  { k: "todas", t: "Todas", ok: () => true },
  { k: "alertas", t: "Alertas", ok: (l: Ligacao) => l.nivel !== "ok" && l.status !== "nao_atendeu" },
  { k: "perdidas", t: "Não atendidas", ok: (l: Ligacao) => l.status === "nao_atendeu" },
  { k: "bem", t: "Tudo bem", ok: (l: Ligacao) => l.nivel === "ok" && l.status === "atendida" },
] as const;

export default async function Ligacoes({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { store } = await exigirSessao();
  const todas = await store.ligacoes(200);
  const pedido = (await searchParams).f;
  const f = FILTROS.find((x) => x.k === pedido) ?? FILTROS[0];
  const ligacoes = todas.filter(f.ok);
  return (
    <div className="enter">
      <LargeTitle title="Ligações" />
      {todas.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Filtrar ligações">
          {FILTROS.map((x) => {
            const n = todas.filter(x.ok).length;
            const ativo = x.k === f.k;
            return (
              <Link key={x.k} href={x.k === "todas" ? "/app/ligacoes" : `/app/ligacoes?f=${x.k}`} role="tab" aria-selected={ativo} scroll={false}
                className={`toque shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ${ativo ? "bg-brand-deep text-white" : "bg-surface text-label"}`}>
                {x.t} <span className={`num ${ativo ? "opacity-70" : "text-label-3"}`}>{n}</span>
              </Link>
            );
          })}
        </div>
      )}
      {todas.length > 0 && !ligacoes.length && <p className="px-5 pt-6 text-[15px] text-label-2">Nenhuma ligação neste filtro.</p>}
      {!ligacoes.length && (
        <Empty icon={<Phone className="size-6" />} title="Nenhuma ligação ainda" action={<ButtonLink href="/app/chamada">Fazer ligação de teste</ButtonLink>}>
          Cada conversa da Clara aparece aqui com o resumo.
        </Empty>
      )}
      {ligacoes.length > 0 && (
        <ol className="mx-4 mt-3 overflow-hidden rounded-[22px] bg-surface">
          {ligacoes.map((l, i) => {
            const d = new Date(l.inicio);
            const novoDia = i === 0 || diaBR(new Date(ligacoes[i - 1].inicio)) !== diaBR(d);
            const dom = diaSemanaBR(d) === 0;
            const cor = l.status === "nao_atendeu" ? "bg-warn" : l.nivel === "ok" ? "bg-brand" : l.nivel === "warn" ? "bg-warn" : "bg-danger";
            return (
              <li key={l.id} className="[&:not(:first-child)]:border-t [&:not(:first-child)]:border-sep">
                <Link href={`/app/ligacoes/${l.id}`} className="toque grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 active:bg-surface-2">
                  <span className={`text-center ${novoDia ? "" : "invisible"}`} aria-hidden={!novoDia}>
                    <span className={`font-display num block text-[28px] leading-none font-[780] ${dom ? "text-danger" : ""}`}>{diaDoMes(d)}</span>
                    <span className="block text-[12px] font-semibold text-label-3">{rotuloCurto(d)}</span>
                  </span>
                  <span>
                    <span className="num flex items-center gap-2 text-[15px] font-semibold">
                      <i className={`size-2.5 shrink-0 rounded-full ${cor}`} />
                      {horaBR(d)}
                      <span className="font-normal text-label-2">{l.status === "nao_atendeu" ? "não atendeu" : `${Math.max(1, Math.round(l.duracao_seg / 60))} min`}</span>
                      {l.teste && <Badge>teste</Badge>}
                    </span>
                    <span className="mt-0.5 block truncate text-[14.5px] text-label-2">{l.motivo || l.resumo}</span>
                  </span>
                  <ChevronRight className="size-4 text-label-3" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
