import { CheckCircle2, AlertTriangle, PhoneMissed, Phone } from "lucide-react";
import Link from "next/link";
import { Badge, ButtonLink, Empty, Group, LargeTitle, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, horaBR, rotuloDia } from "@/lib/datas";
import type { Ligacao } from "@/lib/types";

export const metadata = { title: "Ligações" };

function IconeLigacao({ l }: { l: Ligacao }) {
  const c = l.status === "nao_atendeu" ? "bg-warn-soft text-warn" : l.nivel === "ok" ? "bg-brand-soft text-brand" : l.nivel === "warn" ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger";
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-full ${c}`}>
      {l.status === "nao_atendeu" ? <PhoneMissed className="size-5" /> : l.nivel === "ok" ? <CheckCircle2 className="size-5" /> : <AlertTriangle className="size-5" />}
    </span>
  );
}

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
  const grupos = new Map<string, Ligacao[]>();
  for (const l of ligacoes) {
    const k = diaBR(new Date(l.inicio));
    grupos.set(k, [...(grupos.get(k) ?? []), l]);
  }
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
                className={`toque shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ${ativo ? "bg-label text-bg" : "bg-surface text-label shadow-[var(--shadow)]"}`}>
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
      {[...grupos.entries()].map(([dia, ls]) => (
        <section key={dia}>
          <SectionLabel>{rotuloDia(new Date(ls[0].inicio))}</SectionLabel>
          <Group>
            {ls.map((l) => (
              <Link key={l.id} href={`/app/ligacoes/${l.id}`} className="toque flex gap-3 px-4 py-3.5 active:bg-surface-2 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-sep">
                <IconeLigacao l={l} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="num flex-1 text-[16px] font-semibold">
                      {horaBR(new Date(l.inicio))}
                      <span className="font-normal text-label-2"> · {l.status === "nao_atendeu" ? "não atendeu" : `${Math.max(1, Math.round(l.duracao_seg / 60))} min`}</span>
                    </p>
                    {l.teste && <Badge>teste</Badge>}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[14.5px] text-label-2">{l.motivo || l.resumo}</p>
                </div>
              </Link>
            ))}
          </Group>
        </section>
      ))}
    </div>
  );
}
