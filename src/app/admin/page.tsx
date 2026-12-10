import { Clara } from "@/components/Clara";
import { admin } from "@/lib/auth/session";
import { PLANOS } from "@/lib/types";
import { exigirAdmin, responder } from "./acoes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel Narvi", robots: { index: false, follow: false } };

const TIPO = { duvida: "Dúvida", problema: "Problema", lgpd: "LGPD", cancelamento: "Cancelamento", arrependimento: "Arrependimento (reembolsar)" } as const;
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Painel da equipe: números do negócio e atendimento. Não mostra dados de saúde. */
export default async function Painel() {
  await exigirAdmin();
  const [p, abertos] = await Promise.all([admin.painel(), admin.listarAtendimentos("aberto")]);
  const taxa = p.ligacoes7d ? Math.round((p.atendidas7d / p.ligacoes7d) * 100) : 0;
  const numeros: [string, string, string?][] = [
    ["Receita mensal", brl(p.mrr), `${p.assinaturas.ativa} assinaturas ativas`],
    ["Em teste", String(p.assinaturas.teste), `${p.assinaturas.pendente} aguardando pagamento`],
    ["Contas", String(p.contas), `${p.comPessoa} com pessoa cadastrada`],
    ["Celulares ativos", String(p.celularesAtivos), "recebendo a ligação"],
    ["Ligações (7 dias)", String(p.ligacoes7d), `${taxa}% atendidas`],
    ["Alertas (7 dias)", String(p.alertas7d), "atenção ou urgente"],
    ["Cancelados", String(p.assinaturas.cancelada), `${p.assinaturas.pausada} pausados`],
    ["Atendimento", String(p.atendimentosAbertos), "pedidos abertos"],
  ];
  return (
    <main className="mx-auto max-w-[1100px] px-5 pt-8 pb-16 safe-t">
      <header className="flex items-center gap-3">
        <Clara size={40} />
        <h1 className="font-display text-[40px] leading-none font-[780]">Painel Narvi</h1>
      </header>

      <section className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3" aria-label="Números">
        {numeros.map(([t, v, d]) => (
          <div key={t} className="rounded-[22px] bg-surface p-5">
            <p className="text-[13.5px] font-medium text-label-2">{t}</p>
            <p className="font-display num mt-1 text-[38px] leading-none font-[800]">{v}</p>
            {d && <p className="mt-1.5 text-[13px] text-label-3">{d}</p>}
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-[22px] bg-surface p-5" aria-label="Planos ativos">
        <p className="text-[13.5px] font-medium text-label-2">Planos ativos</p>
        <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-surface-2">
          {(Object.keys(PLANOS) as (keyof typeof PLANOS)[]).map((k, i) => (
            <span key={k} style={{ width: `${p.assinaturas.ativa ? (p.planos[k] / p.assinaturas.ativa) * 100 : 0}%` }} className={["bg-[#7fd1a8]", "bg-brand", "bg-label"][i]} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-[13.5px] text-label-2">
          {(Object.keys(PLANOS) as (keyof typeof PLANOS)[]).map((k, i) => (
            <span key={k} className="flex items-center gap-1.5"><i className={`size-2.5 rounded-full ${["bg-[#7fd1a8]", "bg-brand", "bg-label"][i]}`} />{PLANOS[k].nome}: <b className="text-label">{p.planos[k]}</b></span>
          ))}
        </div>
      </section>

      <h2 className="font-display mt-10 mb-3 text-[26px] font-[740]">Atendimento aberto ({abertos.length})</h2>
      {abertos.length ? (
        <ul className="flex flex-col gap-3">
          {abertos.map((a) => (
            <li key={a.id} className="rounded-[22px] bg-surface p-5">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="num font-semibold">{a.protocolo}</span>
                <span className={`rounded-full px-2.5 py-0.5 font-semibold ${a.tipo === "arrependimento" ? "bg-danger-soft text-danger" : "bg-surface-2"}`}>{TIPO[a.tipo]}</span>
                <span className="text-label-3">{new Date(a.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}</span>
                {a.email && <span className="text-label-2">{a.email}</span>}
              </div>
              <p className="mt-2 text-[15.5px] whitespace-pre-wrap">{a.mensagem}</p>
              <form action={responder.bind(null, a.id)} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <textarea name="resposta" required minLength={2} maxLength={4000} rows={2} aria-label={`Resposta para ${a.protocolo}`} className="flex-1 rounded-[14px] border border-sep bg-bg px-3 py-2 text-[15px] outline-none focus:border-brand" />
                <button className="toque h-11 shrink-0 rounded-full bg-brand px-5 text-[15px] font-semibold text-brand-ink sm:self-end">Responder</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-label-2">Nenhum pedido aberto.</p>
      )}
      <p className="mt-10 text-[13px] text-label-3">Este painel não mostra conversas nem dados de saúde. Acesso só para os e-mails em ADMIN_EMAILS.</p>
    </main>
  );
}
