import { BarChart3, FileText } from "lucide-react";
import Link from "next/link";
import { ButtonLink, Card, Empty, LargeTitle, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, diaDoMes, diaSemanaBR } from "@/lib/datas";
import type { Ligacao } from "@/lib/types";
import { CopiarRelatorio } from "./copiar";

export const metadata = { title: "Relatório" };

export default async function Relatorio() {
  const { store } = await exigirSessao();
  const [ligacoes, idoso] = await Promise.all([store.ligacoes(400), store.idoso()]);
  const agora = Date.now();
  const doMes = ligacoes.filter((l) => agora - new Date(l.inicio).getTime() < 30 * 864e5);
  const atendidas = doMes.filter((l) => l.status === "atendida");
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + "%" : "—");
  const remOk = atendidas.filter((l) => l.remedio === "tomou").length;
  const alertas = doMes.filter((l) => l.nivel !== "ok").length;
  const media = atendidas.length ? (atendidas.reduce((a, l) => a + l.duracao_seg, 0) / atendidas.length / 60).toFixed(1).replace(".", ",") : "—";
  const humores = new Map<string, number>();
  atendidas.forEach((l) => l.humor && l.humor !== "—" && humores.set(l.humor.toLowerCase(), (humores.get(l.humor.toLowerCase()) ?? 0) + 1));
  const totalH = [...humores.values()].reduce((a, b) => a + b, 0) || 1;
  const porDia = new Map<string, Ligacao>();
  for (const l of [...doMes].reverse()) porDia.set(diaBR(new Date(l.inicio)), l);
  const dias = Array.from({ length: 30 }, (_, i) => new Date(agora - (29 - i) * 864e5));

  const texto = [
    `Relatório Tododia — ${idoso?.nome ?? ""}${idoso?.idade ? `, ${idoso.idade} anos` : ""}`,
    `Período: últimos 30 dias`,
    `Ligações atendidas: ${pct(atendidas.length, doMes.length)} (${atendidas.length} de ${doMes.length})`,
    `Remédio confirmado na ligação: ${pct(remOk, atendidas.length)}`,
    `Dias com alerta: ${alertas}`,
    ...doMes.filter((l) => l.nivel !== "ok").slice(0, 10).map((l) => `- ${new Date(l.inicio).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}: ${l.motivo || l.resumo}`),
  ].join("\n");

  return (
    <div className="enter">
      <LargeTitle title="Relatório" subtitle="Últimos 30 dias" />
      {!doMes.length ? (
        <Empty icon={<BarChart3 className="size-6" />} title="Sem dados ainda">O relatório aparece depois das primeiras ligações.</Empty>
      ) : (
        <>
          <div className="mx-4 grid grid-cols-2 gap-3">
            {[
              [pct(atendidas.length, doMes.length), "ligações atendidas", "bg-brand-soft", "text-brand-ink-soft"],
              [pct(remOk, atendidas.length), "remédio confirmado", "bg-lilas-soft", "text-lilas"],
              [String(alertas), alertas === 1 ? "dia com alerta" : "dias com alerta", "bg-warn-soft", "text-warn"],
              [media === "—" ? "—" : `${media} min`, "de conversa, em média", "bg-ceu-soft", "text-ceu"],
            ].map(([v, l, fundo, cor]) => (
              <div key={l} className={`rounded-[var(--radius-card)] p-4 ${fundo}`}>
                <p className={`font-display num text-[40px] leading-none font-[780] ${cor}`}>{v}</p>
                <p className="mt-1.5 text-[14px] text-label-2">{l}</p>
              </div>
            ))}
          </div>

          <SectionLabel>Dia a dia</SectionLabel>
          <Card className="mx-4">
            <div className="grid grid-cols-7 gap-1.5 pb-1.5 text-center text-[12px] font-semibold text-label-3" aria-hidden>
              {["D", "S", "T", "Q", "Q", "S", "S"].map((x, i) => <span key={i} className={i === 0 ? "text-danger" : ""}>{x}</span>)}
            </div>
            <ol className="grid grid-cols-7 gap-1.5" aria-label="Calendário dos últimos 30 dias">
              {Array.from({ length: diaSemanaBR(dias[0]) }, (_, i) => <li key={"v" + i} aria-hidden />)}
              {dias.map((d) => {
                const l = porDia.get(diaBR(d));
                const dom = diaSemanaBR(d) === 0;
                const c = !l ? (dom ? "bg-surface-2 text-danger/70" : "bg-surface-2 text-label-3") : l.status === "nao_atendeu" || l.nivel === "warn" ? "bg-warn text-white" : l.nivel === "ok" ? "bg-brand text-brand-ink" : "bg-danger text-white";
                const cls = `font-display num grid aspect-square place-items-center rounded-[10px] text-[16px] font-[720] ${c}`;
                return (
                  <li key={d.toISOString()}>
                    {l ? <Link href={`/app/ligacoes/${l.id}`} className={`toque ${cls}`}>{diaDoMes(d)}</Link> : <span className={cls}>{diaDoMes(d)}</span>}
                  </li>
                );
              })}
            </ol>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-label-2">
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-brand" />Tudo bem</span>
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-warn" />Atenção</span>
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-danger" />Urgente</span>
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-surface-2 ring-1 ring-sep" />Sem ligação</span>
            </div>
          </Card>

          {humores.size > 0 && (
            <>
              <SectionLabel>Humor nas conversas</SectionLabel>
              <Card className="mx-4 flex flex-col gap-3">
                {[...humores.entries()].sort((a, b) => b[1] - a[1]).map(([h, n]) => (
                  <div key={h} className="grid grid-cols-[84px_1fr_44px] items-center gap-3 text-[15px]">
                    <span className="capitalize">{h}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round((n / totalH) * 100)}%` }} /></span>
                    <span className="num text-right text-label-2">{Math.round((n / totalH) * 100)}%</span>
                  </div>
                ))}
              </Card>
            </>
          )}
          <div className="mx-4 mt-6 flex flex-col gap-2">
            <CopiarRelatorio texto={texto} />
            <ButtonLink href="/app/relatorio/medico" variant="secondary" full>
              <FileText className="size-[18px]" /> Relatório para o médico
            </ButtonLink>
          </div>
        </>
      )}
    </div>
  );
}
