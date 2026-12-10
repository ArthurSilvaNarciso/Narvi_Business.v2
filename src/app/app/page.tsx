import { AlertTriangle, BellRing, CheckCircle2, Clock3, Phone, PhoneMissed, Pill, PlayCircle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, ButtonLink, Card, Empty, Group, LargeTitle, Notice, Row, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, diaDoMes, diaSemanaCurto, fmtHora, horaBR, minutosAgoraBR, rotuloDia, saudacao } from "@/lib/datas";
import { PLANOS, type Ligacao } from "@/lib/types";

export const metadata = { title: "Hoje" };
const NIVEL = { ok: { t: "Tudo bem", tone: "ok" }, warn: { t: "Atenção", tone: "warn" }, urg: { t: "Urgente", tone: "urg" } } as const;

export default async function Hoje({ searchParams }: { searchParams: Promise<{ "bem-vindo"?: string }> }) {
  const { store } = await exigirSessao();
  const [perfil, idoso, remedios, ligacoes, assinatura, aparelhos] = await Promise.all([store.perfil(), store.idoso(), store.remedios(), store.ligacoes(40), store.assinatura(), store.aparelhos()]);
  const tomadas = await store.tomadas(diaBR(new Date()));
  const celularAtivo = aparelhos.some((a) => a.push);
  if (!idoso) redirect("/app/boas-vindas");
  const bemVindo = (await searchParams)["bem-vindo"];
  const nome = idoso.apelido || idoso.nome.split(" ")[0];
  const agora = new Date();
  const hoje = diaBR(agora);
  const deHoje = ligacoes.find((l) => diaBR(new Date(l.inicio)) === hoje && (l.transcricao.length > 0 || l.status === "nao_atendeu"));
  const ultima = ligacoes[0];
  const alerta = ligacoes.filter((l) => Date.now() - new Date(l.inicio).getTime() < 3 * 864e5).find((l) => l.nivel !== "ok");
  const [h, m] = idoso.horario.split(":").map(Number);
  const faltam = h * 60 + m - minutosAgoraBR(agora);
  const semana = Array.from({ length: 7 }, (_, i) => new Date(agora.getTime() - (6 - i) * 864e5));
  const porDia = new Map<string, Ligacao>();
  for (const l of [...ligacoes].reverse()) porDia.set(diaBR(new Date(l.inicio)), l);

  return (
    <div className="enter">
      <LargeTitle
        subtitle={`${saudacao(agora)}${perfil?.nome ? ", " + perfil.nome.split(" ")[0] : ""}`}
        title={nome}
        right={
          <Link href="/app/ajustes/pessoa" aria-label="Dados da pessoa acompanhada" className="mb-1 grid size-11 place-items-center rounded-full bg-brand text-[18px] font-semibold text-brand-ink">
            {nome.replace(/^(Dona|Seu|Sr\.?|Sra\.?) /i, "").charAt(0).toUpperCase()}
          </Link>
        }
      />

      {bemVindo && (
        <div className="mx-4 mb-3">
          <Notice tone="ok" icon={<CheckCircle2 className="size-5" />} title="Tudo pronto">
            Faça uma ligação de teste para ver como a Clara conversa com {nome}.
          </Notice>
        </div>
      )}

      <Card className="mx-4">
        <div className="flex items-center gap-4">
          <span className={`grid size-14 shrink-0 place-items-center rounded-full ${deHoje ? (deHoje.nivel === "ok" ? "bg-brand-soft text-brand" : deHoje.nivel === "warn" ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger") : "bg-surface-2 text-label-2"}`}>
            {deHoje ? deHoje.status === "nao_atendeu" ? <PhoneMissed className="size-6" /> : deHoje.nivel === "ok" ? <CheckCircle2 className="size-7" /> : <AlertTriangle className="size-6" /> : <Clock3 className="size-6" />}
          </span>
          <div className="flex-1">
            <p className="text-[13px] font-medium text-label-2">{deHoje ? "Ligação de hoje" : "Próxima ligação"}</p>
            <p className="text-[20px] leading-tight font-semibold">
              {deHoje ? (deHoje.status === "nao_atendeu" ? "Não atendeu" : NIVEL[deHoje.nivel].t) : faltam > 0 ? `Hoje às ${fmtHora(idoso.horario)}` : `Amanhã às ${fmtHora(idoso.horario)}`}
            </p>
            <p className="num mt-0.5 text-[14px] text-label-2">
              {deHoje
                ? `${horaBR(new Date(deHoje.inicio))} · ${Math.max(1, Math.round(deHoje.duracao_seg / 60))} min de conversa`
                : faltam > 0
                  ? `Em ${faltam >= 60 ? `${Math.floor(faltam / 60)} h ${faltam % 60} min` : `${faltam} min`}`
                  : "A ligação de hoje ainda não foi registrada"}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <ButtonLink href="/app/chamada" size="md" className="whitespace-nowrap px-3">
            <Phone className="size-[18px]" /> Ligar agora
          </ButtonLink>
          <ButtonLink href="/app/chamada?exemplo=1" variant="secondary" size="md" className="whitespace-nowrap px-3">
            <PlayCircle className="size-[18px]" /> Ouvir exemplo
          </ButtonLink>
        </div>
      </Card>

      {!celularAtivo && (
        <Link href="/app/ajustes/aparelho" className="mx-4 mt-3 block active:opacity-80">
          <Notice tone="neutral" icon={<BellRing className="size-5" />} title={`Ative a ligação no celular de ${nome}`}>
            Grátis. Leva 1 minuto.
          </Notice>
        </Link>
      )}

      {alerta && (
        <div className="mx-4 mt-3">
          <Link href={`/app/ligacoes/${alerta.id}`}>
            <Notice tone={alerta.nivel === "urg" ? "urg" : "warn"} icon={<AlertTriangle className="size-5" />} title={`${NIVEL[alerta.nivel].t} · ${rotuloDia(new Date(alerta.inicio))}`}>
              {alerta.motivo || alerta.resumo}
            </Notice>
          </Link>
        </div>
      )}

      <SectionLabel action={ligacoes.length > 0 && <Link href="/app/ligacoes" className="text-[15px] font-medium text-brand">Ver todas</Link>}>Último resumo</SectionLabel>
      {ultima ? (
        <Link href={`/app/ligacoes/${ultima.id}`} className="block">
          <Card className="mx-4 active:opacity-80">
            <div className="flex items-center gap-2">
              <p className="flex-1 text-[14px] text-label-2">
                {rotuloDia(new Date(ultima.inicio))}, {horaBR(new Date(ultima.inicio))}
              </p>
              <Badge tone={NIVEL[ultima.nivel].tone}>{NIVEL[ultima.nivel].t}</Badge>
            </div>
            <p className="mt-2 text-[16px] leading-relaxed">{ultima.resumo}</p>
            <div className="mt-3 flex gap-4 text-[13.5px] text-label-2">
              <span>Humor: <b className="font-medium text-label">{ultima.humor}</b></span>
              <span>Remédio: <b className="font-medium text-label">{ultima.remedio}</b></span>
            </div>
          </Card>
        </Link>
      ) : (
        <Group>
          <Empty icon={<Phone className="size-6" />} title="Nenhuma ligação ainda">
            Faça uma ligação de teste para ver o primeiro resumo.
          </Empty>
        </Group>
      )}

      <SectionLabel>Últimos 7 dias</SectionLabel>
      <Card className="mx-4">
        <ol className="grid grid-cols-7 text-center">
          {semana.map((d) => {
            const l = porDia.get(diaBR(d));
            const cor = !l ? "bg-surface-2 text-label-3" : l.nivel === "ok" ? "bg-brand text-brand-ink" : l.nivel === "warn" ? "bg-warn text-white" : "bg-danger text-white";
            return (
              <li key={d.toISOString()} className="flex flex-col items-center gap-1.5">
                <span className="text-[12px] font-medium text-label-3">{diaSemanaCurto(d)}</span>
                {l ? (
                  <Link href={`/app/ligacoes/${l.id}`} aria-label={`${rotuloDia(d)}: ${l.status === "nao_atendeu" ? "não atendeu" : NIVEL[l.nivel].t}`} className={`toque num grid size-9 place-items-center rounded-full text-[14px] font-semibold ${cor}`}>
                    {diaDoMes(d)}
                  </Link>
                ) : (
                  <span className={`num grid size-9 place-items-center rounded-full text-[14px] font-semibold ${cor}`} title="Sem ligação">{diaDoMes(d)}</span>
                )}
              </li>
            );
          })}
        </ol>
      </Card>

      <SectionLabel action={<Link href="/app/ajustes/remedios" className="text-[15px] font-medium text-brand">Editar</Link>}>Remédios de hoje</SectionLabel>
      <Group>
        {remedios.length ? (
          remedios.map((r) => {
            const t = tomadas.find((x) => x.nome === r.nome && x.horario === r.horario);
            const det = !t ? undefined : t.status === "tomou" ? `Tomou hoje · confirmado às ${horaBR(new Date(t.atualizado_em))}` : t.status === "pulou" ? "Pulou hoje" : "Lembrado, ainda sem confirmação";
            return (
              <Row key={r.id} icon={t?.status === "tomou" ? <CheckCircle2 className="size-[18px]" /> : <Pill className="size-[18px]" />} title={r.nome} detail={det} value={<span className="num">{fmtHora(r.horario)}</span>} />
            );
          })
        ) : (
          <Row title={<span className="text-label-2">Nenhum remédio cadastrado</span>} href="/app/ajustes/remedios" />
        )}
      </Group>

      {assinatura && (
        <Link href="/app/ajustes/plano" className="mx-4 mt-6 block rounded-[18px] border border-sep px-4 py-3 text-[14px] text-label-2">
          Plano {PLANOS[assinatura.plano].nome} ·{" "}
          {assinatura.status === "teste" && assinatura.teste_ate
            ? `teste grátis até ${new Date(assinatura.teste_ate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}`
            : { ativa: "ativo", pendente: "pagamento pendente", pausada: "pausado", cancelada: "cancelado", teste: "teste" }[assinatura.status]}
        </Link>
      )}
    </div>
  );
}
