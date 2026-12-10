import { FileText } from "lucide-react";
import { ButtonLink, Empty, NavBar } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, fmtHora } from "@/lib/datas";
import { PLANOS } from "@/lib/types";
import { Imprimir } from "./imprimir";

export const metadata = { title: "Relatório para o médico" };

const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });

/** Relatório de 30 dias em formato de documento, para imprimir ou salvar em PDF (plano Cuidado+). */
export default async function RelatorioMedico() {
  const { store } = await exigirSessao();
  const [assinatura, idoso, remedios, ligacoes, perfil] = await Promise.all([store.assinatura(), store.idoso(), store.remedios(), store.ligacoes(400), store.perfil()]);

  if (assinatura?.plano !== "cuidado")
    return (
      <>
        <NavBar back="/app/relatorio" title="Relatório para o médico" />
        <Empty icon={<FileText className="size-6" />} title={`Disponível no plano ${PLANOS.cuidado.nome}`} action={<ButtonLink href="/app/ajustes/plano">Ver planos</ButtonLink>}>
          Um documento de 30 dias com remédios confirmados, humor, sono e alertas, pronto para levar à consulta.
        </Empty>
      </>
    );

  const agora = new Date();
  const inicio = new Date(agora.getTime() - 29 * 864e5);
  const tomadas = await store.tomadasPeriodo(diaBR(inicio), diaBR(agora));
  const doMes = ligacoes.filter((l) => !l.teste && new Date(l.inicio) >= inicio);
  const conversas = doMes.filter((l) => l.status === "atendida" && l.transcricao.length > 0);
  const naoAtendeu = doMes.filter((l) => l.status === "nao_atendeu").length;
  const alertas = doMes.filter((l) => l.nivel !== "ok");
  const humores = new Map<string, number>();
  conversas.forEach((l) => l.humor && l.humor !== "—" && humores.set(l.humor.toLowerCase(), (humores.get(l.humor.toLowerCase()) ?? 0) + 1));
  const adesao = remedios.map((r) => {
    const t = tomadas.filter((x) => x.nome === r.nome && x.horario === r.horario);
    const ok = t.filter((x) => x.status === "tomou").length;
    const pedidos = t.length;
    return { ...r, ok, pedidos, pct: pedidos ? Math.round((ok / pedidos) * 100) : null };
  });

  return (
    <>
      <div className="print:hidden"><NavBar back="/app/relatorio" title="Relatório para o médico" right={<Imprimir />} /></div>
      <article className="doc mx-4 mb-10 rounded-[18px] bg-surface p-6 text-[14px] leading-relaxed text-label shadow-[var(--shadow)] print:m-0 print:rounded-none print:p-0 print:shadow-none">
        <header className="border-b border-sep pb-4">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-label-2 uppercase">Tododia · relatório de acompanhamento</p>
          <h1 className="mt-1 text-[24px] leading-tight font-bold">{idoso?.nome}</h1>
          <p className="text-label-2">
            {[idoso?.idade ? `${idoso.idade} anos` : "", idoso?.cidade].filter(Boolean).join(" · ")}
            {" · "}Período: {data(inicio.toISOString())} a {data(agora.toISOString())}
          </p>
          <p className="text-label-2">Responsável: {perfil?.nome}{perfil?.whatsapp ? ` · WhatsApp (${perfil.whatsapp.slice(2, 4)}) ${perfil.whatsapp.slice(4, -4)}-${perfil.whatsapp.slice(-4)}` : ""}</p>
        </header>

        <section className="mt-5">
          <h2 className="text-[15px] font-bold">Resumo</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1">
            <li>Conversas realizadas: <b>{conversas.length}</b></li>
            <li>Ligações sem resposta: <b>{naoAtendeu}</b></li>
            <li>Dias com alerta: <b>{new Set(alertas.map((l) => diaBR(new Date(l.inicio)))).size}</b></li>
            <li>Duração média: <b>{conversas.length ? `${(conversas.reduce((a, l) => a + l.duracao_seg, 0) / conversas.length / 60).toFixed(1).replace(".", ",")} min` : "—"}</b></li>
          </ul>
        </section>

        <section className="mt-5">
          <h2 className="text-[15px] font-bold">Remédios (confirmação pelo próprio paciente no app)</h2>
          {adesao.length ? (
            <table className="mt-2 w-full border-collapse text-left">
              <thead><tr className="border-b border-sep text-label-2"><th className="py-1.5 font-medium">Remédio</th><th className="py-1.5 font-medium">Horário</th><th className="py-1.5 text-right font-medium">Confirmado</th></tr></thead>
              <tbody>
                {adesao.map((r) => (
                  <tr key={r.id} className="border-b border-sep/60">
                    <td className="py-1.5">{r.nome}</td>
                    <td className="num py-1.5">{fmtHora(r.horario)}</td>
                    <td className="num py-1.5 text-right">{r.pct === null ? "sem registros" : `${r.ok} de ${r.pedidos} (${r.pct}%)`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mt-2 text-label-2">Nenhum remédio cadastrado.</p>}
        </section>

        {humores.size > 0 && (
          <section className="mt-5">
            <h2 className="text-[15px] font-bold">Humor relatado nas conversas</h2>
            <p className="mt-2">{[...humores.entries()].sort((a, b) => b[1] - a[1]).map(([h, n]) => `${h}: ${n}`).join(" · ")}</p>
          </section>
        )}

        <section className="mt-5">
          <h2 className="text-[15px] font-bold">Ocorrências</h2>
          {alertas.length ? (
            <ul className="mt-2 flex flex-col gap-1.5">
              {alertas.slice(0, 20).map((l) => (
                <li key={l.id}><b className="num">{data(l.inicio)}</b> · {l.nivel === "urg" ? "Urgente" : "Atenção"}: {l.motivo || l.resumo}</li>
              ))}
            </ul>
          ) : <p className="mt-2 text-label-2">Nenhuma ocorrência no período.</p>}
        </section>

        <footer className="mt-6 border-t border-sep pt-3 text-[12px] text-label-2">
          Relatório gerado em {agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })} a partir das conversas diárias com a assistente virtual Clara. As informações são relatadas pelo próprio paciente e não substituem avaliação clínica.
        </footer>
      </article>
    </>
  );
}
