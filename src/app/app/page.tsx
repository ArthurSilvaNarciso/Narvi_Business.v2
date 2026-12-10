import clsx from "clsx";
import { AlertTriangle, BellRing, Check, ChevronRight, MessageCircleHeart, Moon, Phone, PlayCircle, Sun, Sunset } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clara } from "@/components/Clara";
import { ButtonLink, Notice, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { anoBR, diaBR, diaDoMes, diaSemanaBR, diaSemanaCurto, diaSemanaLongo, fmtHora, horaBR, mesNome, minutosAgoraBR, rotuloDia, saudacao } from "@/lib/datas";
import { PERIODO, periodoDe } from "@/lib/periodo";
import { PLANOS, type Ligacao } from "@/lib/types";

export const metadata = { title: "Hoje" };

const TOM = {
  ok: { t: "Tudo bem", cor: "text-brand", fundo: "bg-brand", suave: "bg-brand-soft text-brand-ink-soft" },
  warn: { t: "Atenção", cor: "text-warn", fundo: "bg-warn", suave: "bg-warn-soft text-warn" },
  urg: { t: "Urgente", cor: "text-danger", fundo: "bg-danger", suave: "bg-danger-soft text-danger" },
} as const;
const tomDe = (l: Ligacao) => (l.status === "nao_atendeu" ? TOM.warn : TOM[l.nivel]);

export default async function Hoje({ searchParams }: { searchParams: Promise<{ "bem-vindo"?: string }> }) {
  const { store } = await exigirSessao();
  const [perfil, idoso, remedios, ligacoes, assinatura, aparelhos] = await Promise.all([store.perfil(), store.idoso(), store.remedios(), store.ligacoes(40), store.assinatura(), store.aparelhos()]);
  if (!idoso) redirect("/app/boas-vindas");
  const agora = new Date();
  const hoje = diaBR(agora);
  const [tomadas, recados] = await Promise.all([store.tomadas(hoje), store.recados(1)]);
  const recado = recados[0];
  const celularAtivo = aparelhos.some((a) => a.push);
  const bemVindo = (await searchParams)["bem-vindo"];
  const nome = idoso.apelido || idoso.nome.split(" ")[0];
  const deHoje = ligacoes.find((l) => diaBR(new Date(l.inicio)) === hoje && (l.transcricao.length > 0 || l.status === "nao_atendeu"));
  const ultima = ligacoes.find((l) => l.transcricao.length > 0) ?? ligacoes[0];
  const alerta = ligacoes.filter((l) => Date.now() - new Date(l.inicio).getTime() < 3 * 864e5).find((l) => l.nivel !== "ok");
  const [h, m] = idoso.horario.split(":").map(Number);
  const faltam = h * 60 + m - minutosAgoraBR(agora);
  const domingo = diaSemanaBR(agora) === 0;
  const semana = Array.from({ length: 7 }, (_, i) => new Date(agora.getTime() - (6 - i) * 864e5));
  const porDia = new Map<string, Ligacao>();
  for (const l of [...ligacoes].reverse()) porDia.set(diaBR(new Date(l.inicio)), l);
  const tomadasOk = remedios.filter((r) => tomadas.some((t) => t.nome === r.nome && t.horario === r.horario && t.status === "tomou")).length;

  return (
    <div className="enter">
      <header className="flex items-center gap-3 px-5 pt-5 pb-3">
        <div className="flex-1">
          <p className="text-[15px] text-label-2">{saudacao(agora)}{perfil?.nome ? `, ${perfil.nome.split(" ")[0]}` : ""}</p>
          <h1 className="font-display text-[40px] leading-[1] font-[760]">{nome}</h1>
        </div>
        <Link href="/app/ajustes/pessoa" aria-label="Dados da pessoa acompanhada" className="toque font-display grid size-12 place-items-center rounded-full bg-brand-deep text-[22px] font-[700] text-white ring-4 ring-brand-soft">
          {nome.replace(/^(Dona|Seu|Sr\.?|Sra\.?) /i, "").charAt(0).toUpperCase()}
        </Link>
      </header>

      {bemVindo && (
        <div className="mx-4 mb-3">
          <Notice tone="ok" icon={<Check className="size-5" />} title="Tudo pronto">Faça uma ligação de teste.</Notice>
        </div>
      )}

      {/* A folha do dia, como uma folhinha de parede */}
      <section aria-label="Ligação de hoje" className="mx-4 overflow-hidden rounded-[26px] bg-surface">
        <div className="flex items-center justify-between bg-brand-deep px-5 py-2 text-[13px] font-semibold text-white">
          <span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-bg" /><i className="size-2.5 rounded-full bg-bg" /></span>
          <span className="capitalize">{mesNome(agora)} · {anoBR(agora)}</span>
          <span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-bg" /><i className="size-2.5 rounded-full bg-bg" /></span>
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 px-5 pt-4 pb-5">
          <div className="text-center">
            <p className={clsx("font-display num text-[96px] leading-[0.82] font-[820]", domingo ? "text-danger" : "text-label")}>{diaDoMes(agora)}</p>
            <p className="mt-2 text-[14px] font-medium text-label-2">{diaSemanaLongo(agora).replace(/^./, (c) => c.toUpperCase())}</p>
          </div>
          <div className={clsx("rounded-[18px] px-4 py-3", deHoje ? (deHoje.status === "nao_atendeu" ? "bg-warn-soft" : { ok: "bg-brand-soft", warn: "bg-warn-soft", urg: "bg-danger-soft" }[deHoje.nivel]) : "bg-surface-2")}>
            <p className="text-[13px] font-medium text-label-2">Ligação de hoje</p>
            {deHoje ? (
              <>
                <p className={clsx("font-display mt-0.5 text-[32px] leading-[1.02] font-[760]", tomDe(deHoje).cor)}>
                  {deHoje.status === "nao_atendeu" ? "Não atendeu" : tomDe(deHoje).t}
                </p>
                <p className="num mt-1 text-[14px] text-label-2">
                  {deHoje.status === "nao_atendeu" ? `tentativas às ${horaBR(new Date(deHoje.inicio))}` : `${horaBR(new Date(deHoje.inicio))} · ${Math.max(1, Math.round(deHoje.duracao_seg / 60))} min de conversa`}
                </p>
              </>
            ) : (
              <>
                <p className="font-display num mt-0.5 text-[32px] leading-[1.02] font-[760]">{faltam > 0 ? fmtHora(idoso.horario) : "Amanhã"}</p>
                <p className="num mt-1 text-[14px] text-label-2">
                  {faltam > 0 ? `em ${faltam >= 60 ? `${Math.floor(faltam / 60)} h ${faltam % 60} min` : `${faltam} min`}` : `às ${fmtHora(idoso.horario)}`}
                </p>
              </>
            )}
          </div>
        </div>
        <div className="picote grid grid-cols-2 gap-2 bg-surface-2 px-4 pt-4 pb-4">
          <ButtonLink href="/app/chamada" className="whitespace-nowrap px-3">
            <Phone className="size-[18px]" /> Ligar agora
          </ButtonLink>
          <ButtonLink href="/app/chamada?exemplo=1" variant="secondary" className="whitespace-nowrap px-3">
            <PlayCircle className="size-[18px]" /> Ouvir exemplo
          </ButtonLink>
        </div>
      </section>

      <Link href="/app/recados" className="toque mx-4 mt-3 flex items-center gap-3 rounded-[22px] bg-sol-soft p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sol-vivo text-[#3a2600]"><MessageCircleHeart className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold">Mandar recado para {nome}</p>
          <p className="truncate text-[14px] text-label-2">
            {recado ? (recado.lido_em ? `Lido às ${horaBR(new Date(recado.lido_em))}: “${recado.texto}”` : `Enviado: “${recado.texto}”`) : "A Clara lê para ela em voz alta"}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-label-3" />
      </Link>

      {alerta && (
        <Link href={`/app/ligacoes/${alerta.id}`} className={clsx("toque mx-4 mt-3 flex items-center gap-3 rounded-[22px] p-4", alerta.nivel === "urg" ? "bg-danger text-white" : "bg-warn-soft text-label")}>
          <AlertTriangle className={clsx("size-6 shrink-0", alerta.nivel !== "urg" && "text-warn")} />
          <div className="flex-1">
            <p className="text-[13px] font-semibold">{alerta.nivel === "urg" ? "Urgente" : "Atenção"} · {rotuloDia(new Date(alerta.inicio))}</p>
            <p className="text-[16px] leading-snug font-semibold">{alerta.motivo || alerta.resumo}</p>
          </div>
          <ChevronRight className="size-5 shrink-0 opacity-60" />
        </Link>
      )}

      {!celularAtivo && (
        <Link href="/app/ajustes/aparelho" className="toque mx-4 mt-3 flex items-center gap-3 rounded-[22px] bg-brand p-4 text-brand-ink">
          <BellRing className="size-6 shrink-0" />
          <div className="flex-1">
            <p className="text-[16px] leading-snug font-semibold">Ative a ligação no celular de {nome}</p>
            <p className="text-[14px]">Grátis. Leva 1 minuto.</p>
          </div>
          <ChevronRight className="size-5 shrink-0" />
        </Link>
      )}

      <SectionLabel action={ligacoes.length > 0 && <Link href="/app/ligacoes" className="text-[15px] font-semibold text-brand">Ver todas</Link>}>Último resumo</SectionLabel>
      {ultima ? (
        <Link href={`/app/ligacoes/${ultima.id}`} className="toque mx-4 block rounded-[22px] bg-surface p-5">
          <div className="flex items-center gap-3">
            <Clara size={36} />
            <p className="flex-1 text-[14px] text-label-2"><b className="font-semibold text-label">Clara</b> · {rotuloDia(new Date(ultima.inicio))}, {horaBR(new Date(ultima.inicio))}</p>
            <span className={clsx("rounded-full px-2.5 py-1 text-[12.5px] font-semibold", tomDe(ultima).suave)}>{ultima.status === "nao_atendeu" ? "Não atendeu" : tomDe(ultima).t}</span>
          </div>
          <p className="mt-3 text-[18px] leading-[1.45]">{ultima.resumo}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[13.5px]">
            <span className="rounded-full bg-surface-2 px-3 py-1">Humor: <b className="font-semibold">{ultima.humor}</b></span>
            <span className="rounded-full bg-surface-2 px-3 py-1">Remédio: <b className="font-semibold">{ultima.remedio}</b></span>
          </div>
        </Link>
      ) : (
        <div className="mx-4 flex items-center gap-4 rounded-[22px] bg-surface p-5">
          <Clara size={44} />
          <p className="text-[16px] text-label-2">O primeiro resumo aparece aqui depois da primeira conversa.</p>
        </div>
      )}

      <SectionLabel>Últimos 7 dias</SectionLabel>
      <ol className="mx-4 grid grid-cols-7 gap-1.5">
        {semana.map((d) => {
          const l = porDia.get(diaBR(d));
          const dom = diaSemanaBR(d) === 0;
          const folha = (
            <>
              <span className={clsx("block h-1.5", l ? tomDe(l).fundo : "bg-sep")} />
              <span className="block pt-1.5 text-[11px] font-semibold text-label-3">{diaSemanaCurto(d)}</span>
              <span className={clsx("font-display num block pb-2 text-[22px] leading-tight font-[760]", dom ? "text-danger" : l ? "text-label" : "text-label-3")}>{diaDoMes(d)}</span>
            </>
          );
          const cls = "block overflow-hidden rounded-[12px] bg-surface text-center";
          return (
            <li key={d.toISOString()}>
              {l ? (
                <Link href={`/app/ligacoes/${l.id}`} aria-label={`${rotuloDia(d)}: ${l.status === "nao_atendeu" ? "não atendeu" : TOM[l.nivel].t}`} className={clsx("toque", cls)}>{folha}</Link>
              ) : (
                <span className={cls} title="Sem ligação">{folha}</span>
              )}
            </li>
          );
        })}
      </ol>

      <SectionLabel action={<Link href="/app/ajustes/remedios" className="text-[15px] font-semibold text-brand">Editar</Link>}>
        Remédios de hoje {remedios.length > 0 && <span className="num font-[500] text-label-3">{tomadasOk}/{remedios.length}</span>}
      </SectionLabel>
      {remedios.length ? (
        <ul className="mx-4 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
          {remedios.map((r) => {
            const t = tomadas.find((x) => x.nome === r.nome && x.horario === r.horario);
            const ok = t?.status === "tomou";
            const per = periodoDe(r.horario);
            const P = PERIODO[per];
            const Icone = per === "manha" ? Sun : per === "tarde" ? Sunset : Moon;
            return (
              <li key={r.id} className={clsx("relative flex flex-col overflow-hidden rounded-[18px] p-3 pt-4", ok ? "bg-brand-soft" : "bg-surface")}>
                <span aria-hidden className={clsx("absolute inset-x-0 top-0 h-1.5", ok ? "bg-brand" : P.fundo)} />
                <div className="flex items-center justify-between">
                  <span className={clsx("flex items-center gap-1 text-[12px] font-semibold", ok ? "text-brand-ink-soft" : P.texto)}><Icone className="size-3.5" />{P.nome}</span>
                  <span className={clsx("grid size-6 place-items-center rounded-full", ok ? "bg-brand text-brand-ink" : t?.status === "lembrado" ? "bg-warn-soft text-warn" : "border-2 border-sep")}>
                    {ok ? <Check className="size-4" strokeWidth={3} /> : t?.status === "lembrado" ? <span className="text-[13px] font-bold">!</span> : null}
                  </span>
                </div>
                <span className="font-display num mt-1 text-[26px] leading-none font-[780]">{fmtHora(r.horario)}</span>
                <p className="mt-2 line-clamp-2 text-[14.5px] leading-tight font-semibold">{r.nome}</p>
                <p className="mt-1 text-[12.5px] leading-snug text-label-2">
                  {ok ? `Tomou às ${horaBR(new Date(t.atualizado_em))}` : t?.status === "lembrado" ? "Lembrado, sem confirmação" : t?.status === "pulou" ? "Pulou hoje" : "Ainda não"}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <Link href="/app/ajustes/remedios" className="toque mx-4 flex items-center gap-3 rounded-[22px] bg-surface p-4 text-[15px] text-label-2">
          Nenhum remédio cadastrado <ChevronRight className="ml-auto size-5" />
        </Link>
      )}

      {assinatura && (
        <Link href="/app/ajustes/plano" className="mx-4 mt-6 flex items-center justify-between rounded-[18px] px-4 py-3 text-[14px] text-label-2 ring-1 ring-sep">
          <span>
            Plano <b className="font-semibold text-label">{PLANOS[assinatura.plano].nome}</b> ·{" "}
            {assinatura.status === "teste" && assinatura.teste_ate
              ? `teste grátis até ${new Date(assinatura.teste_ate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}`
              : { ativa: "ativo", pendente: "pagamento pendente", pausada: "pausado", cancelada: "cancelado", teste: "teste" }[assinatura.status]}
          </span>
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
