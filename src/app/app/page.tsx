import clsx from "clsx";
import { AlertTriangle, BellRing, Check, ChevronRight, Clock3, MessageCircleHeart, Moon, Phone, PlayCircle, Sparkles, Sun, Sunset } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clara } from "@/components/Clara";
import { Notice, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, diaDoMes, diaSemanaBR, diaSemanaCurto, diaSemanaLongo, fmtHora, horaBR, mesNome, minutosAgoraBR, rotuloDia, saudacao } from "@/lib/datas";
import { PERIODO, periodoDe } from "@/lib/periodo";
import { PLANOS, type Ligacao } from "@/lib/types";

export const metadata = { title: "Hoje" };

const TOM = {
  ok: { t: "Tudo bem", cor: "text-brand-ink-soft", fundo: "bg-brand", suave: "bg-brand-soft text-brand-ink-soft", card: "bg-brand-soft", Icon: Check },
  warn: { t: "Atenção", cor: "text-warn", fundo: "bg-warn", suave: "bg-warn-soft text-warn", card: "bg-warn-soft", Icon: AlertTriangle },
  urg: { t: "Urgente", cor: "text-danger", fundo: "bg-danger", suave: "bg-danger-soft text-danger", card: "bg-danger-soft", Icon: AlertTriangle },
} as const;
const tomDe = (l: Ligacao) => (l.status === "nao_atendeu" ? TOM.warn : TOM[l.nivel]);

export default async function Hoje({ searchParams }: { searchParams: Promise<{ "bem-vindo"?: string }> }) {
  const { store } = await exigirSessao();
  const [perfil, idoso, remedios, ligacoes, assinatura, aparelhos] = await Promise.all([store.perfil(), store.idoso(), store.remedios(), store.ligacoes(40), store.assinatura(), store.aparelhos()]);
  if (!idoso) redirect("/app/boas-vindas");
  const agora = new Date();
  const hoje = diaBR(agora);
  const [tomadas, recados, memorias, novidades] = await Promise.all([store.tomadas(hoje), store.recados(1), store.memorias(), store.novidades(5)]);
  const recado = recados[0];
  const porTelefone = idoso?.canal === "telefone";
  const celularAtivo = porTelefone || aparelhos.some((a) => a.push);
  const bemVindo = (await searchParams)["bem-vindo"];
  const nome = idoso.apelido || idoso.nome.split(" ")[0];
  const deHoje = ligacoes.find((l) => diaBR(new Date(l.inicio)) === hoje && (l.transcricao.length > 0 || l.status === "nao_atendeu"));
  const ultima = ligacoes.find((l) => l.transcricao.length > 0) ?? ligacoes[0];
  const alerta = ligacoes.filter((l) => Date.now() - new Date(l.inicio).getTime() < 3 * 864e5).find((l) => l.nivel !== "ok");
  const [h, m] = idoso.horario.split(":").map(Number);
  const faltam = h * 60 + m - minutosAgoraBR(agora);
  const semana = Array.from({ length: 7 }, (_, i) => new Date(agora.getTime() - (6 - i) * 864e5));
  const porDia = new Map<string, Ligacao>();
  for (const l of [...ligacoes].reverse()) porDia.set(diaBR(new Date(l.inicio)), l);
  const tomadasOk = remedios.filter((r) => tomadas.some((t) => t.nome === r.nome && t.horario === r.horario && t.status === "tomou")).length;

  const tom = deHoje ? tomDe(deHoje) : null;
  const dataLonga = `${diaSemanaLongo(agora).replace("-feira", "")}, ${diaDoMes(agora)} de ${mesNome(agora)}`;
  const emQuanto = faltam >= 60 ? `em ${Math.floor(faltam / 60)} h${faltam % 60 ? ` ${faltam % 60} min` : ""}` : `em ${faltam} min`;

  return (
    <div className="enter">
      <header className="flex items-center gap-3 px-5 pt-6 pb-4">
        <div className="flex-1">
          <p className="text-[16px] text-label-2">{saudacao(agora)}{perfil?.nome ? `, ${perfil.nome.split(" ")[0]}` : ""}</p>
          <h1 className="font-display mt-0.5 text-[36px] leading-[1.05] font-[760]">{nome}</h1>
        </div>
        <Link href="/app/ajustes/pessoa" aria-label="Dados da pessoa acompanhada" className="toque font-display grid size-12 place-items-center rounded-full bg-brand-deep text-[21px] font-[700] text-white">
          {nome.replace(/^(Dona|Seu|Sr\.?|Sra\.?) /i, "").charAt(0).toUpperCase()}
        </Link>
      </header>

      {bemVindo && (
        <div className="mx-4 mb-3">
          <Notice tone="ok" icon={<Check className="size-5" />} title="Tudo pronto">Faça uma ligação de teste.</Notice>
        </div>
      )}

      {alerta && (
        <Link href={`/app/ligacoes/${alerta.id}`} className={clsx("toque mx-4 mb-3 flex items-center gap-3 rounded-[22px] p-4", alerta.nivel === "urg" ? "bg-danger text-white" : "bg-warn-soft text-label")}>
          <AlertTriangle className={clsx("size-6 shrink-0", alerta.nivel !== "urg" && "text-warn")} />
          <div className="flex-1">
            <p className="text-[14px] font-semibold">{alerta.nivel === "urg" ? "Urgente" : "Atenção"} · {rotuloDia(new Date(alerta.inicio))}</p>
            <p className="text-[17px] leading-snug font-semibold">{alerta.motivo || alerta.resumo}</p>
          </div>
          <ChevronRight className="size-5 shrink-0 opacity-70" />
        </Link>
      )}

      {/* 1. Como ela está hoje: uma resposta, em letra grande */}
      <section aria-label="Ligação de hoje" className={clsx("mx-4 rounded-[26px] p-5", tom ? tom.card : "bg-surface")}>
        <p className="text-[15px] font-medium text-label-2">Ligação de hoje · <span className="lowercase">{dataLonga}</span></p>
        {deHoje && tom ? (
          <>
            <div className="mt-2 flex items-center gap-3">
              <span className={clsx("grid size-11 shrink-0 place-items-center rounded-full text-white", tom.fundo)}><tom.Icon className="size-6" strokeWidth={2.6} /></span>
              <div>
                <p className={clsx("font-display text-[30px] leading-none font-[760]", tom.cor)}>{deHoje.status === "nao_atendeu" ? "Não atendeu" : tom.t}</p>
                <p className="num mt-1 text-[15px] text-label-2">
                  {deHoje.status === "nao_atendeu" ? `Tentativas às ${horaBR(new Date(deHoje.inicio))}` : `Às ${horaBR(new Date(deHoje.inicio))} · ${Math.max(1, Math.round(deHoje.duracao_seg / 60))} min de conversa`}
                </p>
              </div>
            </div>
            {deHoje.status !== "nao_atendeu" && <p className="mt-4 text-[18px] leading-[1.5]">{deHoje.resumo}</p>}
            <Link href={`/app/ligacoes/${deHoje.id}`} className="mt-4 inline-flex items-center gap-1 text-[16px] font-semibold text-brand-ink-soft">
              Ver a conversa <ChevronRight className="size-4" />
            </Link>
          </>
        ) : (
          <>
            <div className="mt-2 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-label-2"><Clock3 className="size-6" /></span>
              <div>
                <p className="font-display num text-[30px] leading-none font-[760]">{faltam > 0 ? `Às ${fmtHora(idoso.horario)}` : "Amanhã"}</p>
                <p className="mt-1 text-[15px] text-label-2">{faltam > 0 ? `A Clara liga ${emQuanto}` : `A Clara liga às ${fmtHora(idoso.horario)}`}</p>
              </div>
            </div>
            {ultima && ultima.status !== "nao_atendeu" && (
              <Link href={`/app/ligacoes/${ultima.id}`} className="mt-4 block rounded-[18px] bg-surface-2 p-4">
                <span className="flex items-center gap-2 text-[14px] text-label-2"><Clara size={22} /> Última conversa · {rotuloDia(new Date(ultima.inicio)).toLowerCase()}</span>
                <span className="mt-1.5 line-clamp-3 block text-[16px] leading-snug">{ultima.resumo}</span>
              </Link>
            )}
            {!ultima && (
              <Link href="/app/chamada?exemplo=1" className="mt-4 inline-flex items-center gap-2 text-[16px] font-semibold text-brand">
                <PlayCircle className="size-5" /> Ouvir uma ligação de exemplo
              </Link>
            )}
          </>
        )}
      </section>

      {/* 2. Duas ações, sempre no mesmo lugar */}
      <div className="mx-4 mt-3 grid grid-cols-2 gap-3">
        <Link href="/app/chamada" className="toque flex flex-col gap-3 rounded-[22px] bg-brand p-4 text-brand-ink">
          <Phone className="size-7" />
          <span className="text-[17px] leading-tight font-semibold">Ligar agora</span>
        </Link>
        <Link href="/app/recados" aria-label={`Mandar recado para ${nome}`} className="toque flex flex-col gap-3 rounded-[22px] bg-sol-soft p-4">
          <MessageCircleHeart className="size-7 text-sol" />
          <span className="text-[17px] leading-tight font-semibold">Mandar recado</span>
        </Link>
      </div>
      {recado && (
        <p className="mx-5 mt-2 truncate text-[14px] text-label-2">
          {recado.resposta ? <><Check className="mr-1 inline size-4 text-brand" />{nome} respondeu “{recado.resposta}”</> : recado.lido_em ? <><Check className="mr-1 inline size-4 text-brand" />Recado lido às {horaBR(new Date(recado.lido_em))}: “{recado.texto}”</> : <>Recado enviado, ainda não lido: “{recado.texto}”</>}
        </p>
      )}

      {!celularAtivo && (
        <Link href="/app/ajustes/aparelho" className="toque mx-4 mt-3 flex items-center gap-3 rounded-[22px] bg-ceu-soft p-4">
          <BellRing className="size-6 shrink-0 text-ceu" />
          <div className="flex-1">
            <p className="text-[16px] leading-snug font-semibold">Ative a ligação no celular de {nome}</p>
            <p className="text-[14px] text-label-2">Grátis. Leva 1 minuto.</p>
          </div>
          <ChevronRight className="size-5 shrink-0 text-label-3" />
        </Link>
      )}

      {/* 3. Remédios: lista simples, um por linha */}
      <SectionLabel action={<Link href="/app/ajustes/remedios" className="text-[15px] font-semibold text-brand">Editar</Link>}>
        Remédios de hoje {remedios.length > 0 && <span className="num font-[500] text-label-3">{tomadasOk} de {remedios.length}</span>}
      </SectionLabel>
      {remedios.length ? (
        <ul className="mx-4 overflow-hidden rounded-[22px] bg-surface">
          {remedios.map((r) => {
            const t = tomadas.find((x) => x.nome === r.nome && x.horario === r.horario);
            const ok = t?.status === "tomou";
            const per = periodoDe(r.horario);
            const Icone = per === "manha" ? Sun : per === "tarde" ? Sunset : Moon;
            return (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3.5 [&+li]:border-t [&+li]:border-sep">
                <span className={clsx("grid size-10 shrink-0 place-items-center rounded-full", PERIODO[per].suave, PERIODO[per].texto)}><Icone className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[16.5px] leading-tight font-semibold">{r.nome}</p>
                  <p className="num mt-0.5 text-[14px] text-label-2">
                    às {fmtHora(r.horario)} ·{" "}
                    {ok ? (
                      <b className="font-semibold text-brand-ink-soft">Tomou às {horaBR(new Date(t.atualizado_em))}</b>
                    ) : t?.status === "lembrado" ? (
                      <b className="font-semibold text-warn">sem confirmação</b>
                    ) : t?.status === "pulou" ? "pulou hoje" : "ainda não"}
                  </p>
                </div>
                <span aria-hidden className={clsx("grid size-8 shrink-0 place-items-center rounded-full", ok ? "bg-brand text-brand-ink" : "border-2 border-sep")}>
                  {ok && <Check className="size-5" strokeWidth={3} />}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Link href="/app/ajustes/remedios" className="toque mx-4 flex items-center gap-3 rounded-[22px] bg-surface p-4 text-[16px] text-label-2">
          Nenhum remédio cadastrado <ChevronRight className="ml-auto size-5" />
        </Link>
      )}

      {/* 4. O que a Clara sabe dela (aprende nas conversas) */}
      <SectionLabel action={<Link href="/app/memoria" className="text-[15px] font-semibold text-brand">Ver tudo</Link>}>A Clara sabe</SectionLabel>
      <Link href="/app/memoria" className="toque mx-4 block rounded-[22px] bg-surface p-4">
        {novidades.find((n) => !n.contada_em) && (
          <span className="mb-3 flex items-start gap-2.5 rounded-[16px] bg-sol-soft p-3 text-[15px] leading-snug">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-sol" />
            <span><b className="font-semibold">Vai contar para {nome}:</b> {novidades.find((n) => !n.contada_em)!.texto}</span>
          </span>
        )}
        {memorias.length ? (
          <span className="flex flex-wrap gap-2">
            {memorias.slice(0, 5).map((m) => <span key={m.id} className="rounded-full bg-surface-2 px-3 py-1.5 text-[14px]">{m.texto}</span>)}
            {memorias.length > 5 && <span className="rounded-full px-2 py-1.5 text-[14px] text-label-2">+{memorias.length - 5}</span>}
          </span>
        ) : (
          <span className="flex items-center gap-3 text-[15px] text-label-2"><Clara size={32} />O que {nome} contar nas ligações aparece aqui. Toque para contar algo à Clara.</span>
        )}
      </Link>

      {/* 5. A semana num relance */}
      <SectionLabel action={ligacoes.length > 0 && <Link href="/app/ligacoes" className="text-[15px] font-semibold text-brand">Ver todas</Link>}>Esta semana</SectionLabel>
      <ol className="mx-4 grid grid-cols-7 gap-1 rounded-[22px] bg-surface px-2 py-3">
        {semana.map((d) => {
          const l = porDia.get(diaBR(d));
          const dom = diaSemanaBR(d) === 0;
          const hojeD = diaBR(d) === hoje;
          const conteudo = (
            <>
              <span className={clsx("text-[12px] font-semibold", dom ? "text-danger" : "text-label-3")}>{diaSemanaCurto(d)}</span>
              <span className={clsx("num grid size-9 place-items-center rounded-full text-[15px] font-semibold", l ? clsx(tomDe(l).fundo, "text-white") : "bg-surface-2 text-label-3", hojeD && "ring-2 ring-label ring-offset-2 ring-offset-surface")}>{diaDoMes(d)}</span>
            </>
          );
          const cls = "flex flex-col items-center gap-1.5";
          return (
            <li key={d.toISOString()}>
              {l ? (
                <Link href={`/app/ligacoes/${l.id}`} aria-label={`${rotuloDia(d)}: ${l.status === "nao_atendeu" ? "não atendeu" : TOM[l.nivel].t}`} className={clsx("toque", cls)}>{conteudo}</Link>
              ) : (
                <span className={cls} title="Sem ligação">{conteudo}</span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mx-5 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-label-2">
        <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-brand" />Tudo bem</span>
        <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-warn" />Atenção</span>
        <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-danger" />Urgente</span>
      </p>

      {assinatura && assinatura.status !== "ativa" && (
        <Link href="/app/ajustes/plano" className="mx-4 mt-6 flex items-center justify-between rounded-[18px] px-4 py-3 text-[14px] text-label-2 ring-1 ring-sep">
          <span>
            Plano <b className="font-semibold text-label">{PLANOS[assinatura.plano].nome}</b> ·{" "}
            {assinatura.status === "teste" && assinatura.teste_ate
              ? `teste grátis até ${new Date(assinatura.teste_ate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}`
              : { pendente: "pagamento pendente", pausada: "pausado", cancelada: "cancelado", teste: "teste" }[assinatura.status]}
          </span>
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
