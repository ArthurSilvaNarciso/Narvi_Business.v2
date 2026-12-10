import { Clock3, ExternalLink, Heart, HeartPulse, Sparkles, Trash2, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { Clara } from "@/components/Clara";
import { NavBar, SectionLabel } from "@/components/ui";
import { apagarMemoria } from "@/app/app/actions";
import { exigirSessao } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { rotuloDia } from "@/lib/datas";
import type { Memoria, TipoMemoria } from "@/lib/types";
import { NovaMemoria } from "./form";

export const metadata = { title: "O que a Clara sabe" };

const GRUPOS: { tipo: TipoMemoria; t: string; Icon: typeof Heart; cor: string }[] = [
  { tipo: "acompanhar", t: "A Clara acompanha para ela", Icon: Sparkles, cor: "bg-sol-soft text-sol" },
  { tipo: "gosto", t: "Do que gosta", Icon: Heart, cor: "bg-terra-soft text-terra" },
  { tipo: "pessoa", t: "Pessoas queridas", Icon: Users, cor: "bg-ceu-soft text-ceu" },
  { tipo: "rotina", t: "Rotina", Icon: Clock3, cor: "bg-lilas-soft text-lilas" },
  { tipo: "saude", t: "Saúde", Icon: HeartPulse, cor: "bg-danger-soft text-danger" },
];

const origem = (m: Memoria) => `${m.fonte === "familia" ? "Vocês contaram" : "Aprendeu na ligação"} · ${rotuloDia(new Date(m.criado_em)).toLowerCase()}`;

export default async function Page() {
  const { store } = await exigirSessao();
  const [idoso, memorias, novidades] = await Promise.all([store.idoso(), store.memorias(), store.novidades(30)]);
  if (!idoso) redirect("/app/boas-vindas");
  const nome = nomeCurto(idoso);
  return (
    <>
      <NavBar back="/app" title="O que a Clara sabe" />
      <div className="enter pb-8">
        <div className="mx-4 mt-1 flex items-start gap-3">
          <Clara size={44} />
          <p className="flex-1 rounded-[20px] rounded-tl-[6px] bg-surface px-4 py-3 text-[16px] leading-snug">
            {memorias.length ? `Isto é o que eu aprendi conversando com ${nome}. Uso nas próximas ligações. Vocês podem apagar ou me contar mais.` : `Ainda estou conhecendo ${nome}. O que ela me contar nas ligações aparece aqui.`}
          </p>
        </div>

        {novidades.length > 0 && (
          <>
            <SectionLabel>Novidades que achei para ela</SectionLabel>
            <ul className="mx-4 overflow-hidden rounded-[22px] bg-surface">
              {novidades.slice(0, 6).map((n) => (
                <li key={n.id} className="px-4 py-3.5 [&+li]:border-t [&+li]:border-sep">
                  <p className="text-[16px] leading-snug">{n.texto}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13.5px] text-label-2">
                    <a href={n.fonte_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold text-brand">{n.fonte_nome} <ExternalLink className="size-3.5" /></a>
                    · {n.contada_em ? `Contei ${rotuloDia(new Date(n.contada_em)).toLowerCase()}` : n.ligar ? "Vou ligar para contar" : "Conto na próxima ligação"}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}

        {GRUPOS.map(({ tipo, t, Icon, cor }) => {
          const itens = memorias.filter((m) => m.tipo === tipo);
          if (!itens.length) return null;
          return (
            <section key={tipo}>
              <SectionLabel>{t}</SectionLabel>
              <ul className="mx-4 overflow-hidden rounded-[22px] bg-surface">
                {itens.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-3 [&+li]:border-t [&+li]:border-sep">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-full ${cor}`}><Icon className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] leading-snug">{m.texto}</p>
                      <p className="text-[13px] text-label-2">{origem(m)}{m.tipo === "acompanhar" ? " · pesquiso toda manhã" : ""}</p>
                    </div>
                    <form action={apagarMemoria.bind(null, m.id)}>
                      <button aria-label={`Apagar: ${m.texto}`} className="grid size-10 place-items-center rounded-full text-label-3 active:bg-danger-soft active:text-danger"><Trash2 className="size-[18px]" /></button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <SectionLabel>Contar mais</SectionLabel>
        <NovaMemoria nome={nome} />
      </div>
    </>
  );
}
