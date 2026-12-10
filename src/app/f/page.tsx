import clsx from "clsx";
import { AlertTriangle, Check, Phone } from "lucide-react";
import { Clara } from "@/components/Clara";
import { AlertasNesteCelular } from "@/app/app/ajustes/alertas";
import { NovoRecado } from "@/app/app/recados/form";
import { mandarRecadoFamiliar } from "./actions";
import { familiarAtual } from "@/lib/auth/familiar";
import { nomeCurto } from "@/lib/clara/engine";
import { diaBR, fmtHora, horaBR, rotuloDia } from "@/lib/datas";
import { vapid } from "@/lib/push/enviar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Acompanhar", robots: { index: false, follow: false } };

const TOM = { ok: ["Tudo bem", "text-brand"], warn: ["Atenção", "text-warn"], urg: ["Urgente", "text-danger"] } as const;

/** Visão só de leitura para irmãos e netos: resumos, remédios e alertas. */
export default async function Familiar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const f = await familiarAtual();
  const { erro } = await searchParams;
  if (!f)
    return (
      <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col items-center justify-center gap-4 px-6 text-center">
        <Clara size={80} />
        <h1 className="font-display text-[32px] leading-none font-[780]">Acompanhar pelo Tododia</h1>
        <p className="text-[16px] text-label-2">{erro === "link" ? "Este link não vale mais. Peça um novo para quem cuida da conta." : "Abra aqui o link que a família mandou para você."}</p>
      </main>
    );

  const agora = new Date();
  const hoje = diaBR(agora);
  const [idoso, ligacoes, remedios, tomadas, chave] = await Promise.all([f.store.idoso(), f.store.ligacoes(20), f.store.remedios(), f.store.tomadas(hoje), vapid().then((v) => v.publicKey)]);
  const nome = idoso ? nomeCurto(idoso) : "a pessoa";
  const conversas = ligacoes.filter((l) => l.transcricao.length > 0 || l.status === "nao_atendeu");
  const deHoje = conversas.find((l) => diaBR(new Date(l.inicio)) === hoje);
  const ultima = conversas[0];
  const alerta = ligacoes.filter((l) => Date.now() - new Date(l.inicio).getTime() < 3 * 864e5).find((l) => l.nivel !== "ok");

  return (
    <main className="mx-auto min-h-dvh max-w-[480px] px-4 pt-6 pb-12 safe-t">
      <div className="flex items-center gap-3 px-1">
        <Clara size={44} />
        <div>
          <p className="text-[14px] text-label-2">Olá, {f.nome.split(" ")[0]}. Você acompanha</p>
          <h1 className="font-display text-[34px] leading-none font-[780]">{nome}</h1>
        </div>
      </div>

      <section className="mt-5 rounded-[24px] bg-surface p-5" aria-label="Hoje">
        <p className="text-[13px] font-medium text-label-2">Ligação de hoje</p>
        {deHoje ? (
          <>
            <p className={clsx("font-display mt-0.5 text-[34px] leading-none font-[780]", deHoje.status === "nao_atendeu" ? "text-warn" : TOM[deHoje.nivel][1])}>
              {deHoje.status === "nao_atendeu" ? "Não atendeu" : TOM[deHoje.nivel][0]}
            </p>
            <p className="mt-1 text-[14px] text-label-2">{horaBR(new Date(deHoje.inicio))}</p>
          </>
        ) : (
          <p className="font-display mt-0.5 text-[34px] leading-none font-[780]">{idoso ? `às ${fmtHora(idoso.horario)}` : "—"}</p>
        )}
        {idoso?.telefone && (
          <a href={`tel:+${idoso.telefone}`} className="toque mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-brand text-[16px] font-semibold text-brand-ink">
            <Phone className="size-[18px]" /> Ligar para {nome}
          </a>
        )}
      </section>

      {alerta && (
        <div className={clsx("mt-3 flex items-start gap-3 rounded-[22px] p-4", alerta.nivel === "urg" ? "bg-danger text-white" : "bg-warn-soft")}>
          <AlertTriangle className={clsx("mt-0.5 size-5 shrink-0", alerta.nivel !== "urg" && "text-warn")} />
          <p className="text-[15.5px] leading-snug"><b>{alerta.nivel === "urg" ? "Urgente" : "Atenção"} · {rotuloDia(new Date(alerta.inicio))}.</b> {alerta.motivo || alerta.resumo}</p>
        </div>
      )}

      <section className="mt-3 rounded-[24px] bg-surface p-5">
        <AlertasNesteCelular chavePublica={chave} endpoint="/api/familiar/push" />
      </section>

      <section className="mt-6" aria-labelledby="recado">
        <h2 id="recado" className="font-display mb-2 px-1 text-[22px] font-[720]">Mandar recado</h2>
        <NovoRecado pessoa={nome} acao={mandarRecadoFamiliar} />
      </section>

      {ultima && (
        <section className="mt-6">
          <h2 className="font-display mb-2 px-1 text-[22px] font-[720]">Último resumo</h2>
          <div className="rounded-[24px] bg-surface p-5">
            <p className="text-[14px] text-label-2">{rotuloDia(new Date(ultima.inicio))}, {horaBR(new Date(ultima.inicio))}</p>
            <p className="mt-2 text-[17px] leading-relaxed">{ultima.resumo}</p>
          </div>
        </section>
      )}

      {remedios.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display mb-2 px-1 text-[22px] font-[720]">Remédios de hoje</h2>
          <ul className="overflow-hidden rounded-[24px] bg-surface">
            {remedios.map((r) => {
              const t = tomadas.find((x) => x.nome === r.nome && x.horario === r.horario);
              return (
                <li key={r.id} className="flex items-center gap-3 border-sep px-5 py-3.5 [&:not(:first-child)]:border-t">
                  <span className="font-display num w-14 text-[20px] font-[760]">{fmtHora(r.horario)}</span>
                  <span className="flex-1 text-[15.5px]">{r.nome}</span>
                  {t?.status === "tomou" ? <span className="flex items-center gap-1 text-[14px] font-semibold text-brand"><Check className="size-4" /> {horaBR(new Date(t.atualizado_em))}</span> : <span className="text-[14px] text-label-3">{t?.status === "lembrado" ? "sem confirmação" : "—"}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="mt-8 px-1 text-center text-[13px] text-label-3">Você vê os resumos, não as conversas. Emergência: 192.</p>
    </main>
  );
}
