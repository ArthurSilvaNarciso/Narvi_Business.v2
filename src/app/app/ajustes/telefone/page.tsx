import { Brain, Clock3, Pill, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { NavBar, Notice, SectionLabel } from "@/components/ui";
import { admin, exigirSessao } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { fmtHora, horaBR, rotuloDia } from "@/lib/datas";
import { env, mode } from "@/lib/env";
import { telFmt } from "@/lib/voz/puro";
import { EscolherCanal, LigarTeste } from "./forms";

export const metadata = { title: "Como a Clara liga" };

const TIPO = { diaria: "Ligação do dia", lembrete: "Lembrete do remédio", novidade: "Contou uma novidade", recebida: "Ela ligou para a Clara", teste: "Ligação de teste" } as const;
const STATUS = { discando: "Chamando…", simulada: "Chamando…", em_curso: "Em conversa", encerrada: "Conversaram", sem_resposta: "Não atendeu", falhou: "Não completou" } as const;

export default async function Page() {
  const { store, usuario } = await exigirSessao();
  const idoso = await store.idoso();
  const nome = idoso ? nomeCurto(idoso) : "a pessoa";
  const canal = idoso?.canal ?? "app";
  const recentes = canal === "telefone" ? await admin.storeDoDono(usuario.id).ligacoesVoz(8) : [];
  return (
    <>
      <NavBar back="/app/ajustes" title="Como a Clara liga" />
      <div className="enter pb-8">
        <p className="px-5 pt-1 pb-4 text-[16px] text-label-2">Escolha como a Clara chega até {nome}.</p>
        <EscolherCanal atual={canal} nome={nome} />

        {canal === "telefone" && (
          <>
            <SectionLabel>Telefone</SectionLabel>
            <div className="mx-4 overflow-hidden rounded-[22px] bg-surface">
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <span><span className="block text-[14px] text-label-2">Telefone de {nome}</span><b className="num text-[18px] font-semibold">{idoso?.telefone ? telFmt(idoso.telefone) : "Não cadastrado"}</b></span>
                <Link href="/app/ajustes/pessoa" className="text-[15px] font-semibold text-brand">Alterar</Link>
              </div>
              {mode.telefone && (
                <div className="border-t border-sep bg-sol-soft px-4 py-3.5">
                  <span className="block text-[14px] text-label-2">Número da Clara</span>
                  <b className="num text-[22px] font-semibold">{telFmt(env.twilioNumero)}</b>
                  <p className="mt-1 text-[14.5px] leading-snug">Salve no telefone de {nome} com o nome <b>Clara</b>, para ela reconhecer quando tocar. Se {nome} ligar para esse número, a Clara atende e conversa.</p>
                </div>
              )}
            </div>
            {!mode.telefone && (
              <div className="mx-4 mt-3">
                <Notice tone="warn" title="Ligação por telefone em ativação">A equipe Narvi está ligando o número da Clara. Enquanto isso, as ligações saem pelo app.</Notice>
              </div>
            )}
            {mode.telefone && idoso?.telefone && <div className="mt-3"><LigarTeste nome={nome} /></div>}
          </>
        )}

        <SectionLabel>Como funciona</SectionLabel>
        <ul className="mx-4 overflow-hidden rounded-[22px] bg-surface">
          {[
            { Icon: Clock3, cor: "bg-sol-soft text-sol", t: `Liga todo dia${idoso ? ` às ${fmtHora(idoso.horario)}` : ""}`, d: "Conversa uns 5 minutos: sono, humor, remédio e o que ela quiser contar." },
            { Icon: Pill, cor: "bg-lilas-soft text-lilas", t: "Lembra dos remédios", d: "Uma ligação curta na hora do remédio: “Já tomou?”." },
            { Icon: Brain, cor: "bg-ceu-soft text-ceu", t: "Aprende do que ela gosta", d: "O que ela conta vira assunto e fica anotado para vocês." },
            { Icon: Sparkles, cor: "bg-terra-soft text-terra", t: "Pesquisa novidades para ela", d: "Ofertas do mercado, jogo do time, missa. Conta sempre dizendo a fonte." },
            { Icon: ShieldCheck, cor: "bg-brand-soft text-brand-ink-soft", t: "Pede o “sim” dela", d: "Na primeira ligação a Clara se apresenta e pergunta se pode ligar todo dia." },
          ].map(({ Icon, cor, t, d }) => (
            <li key={t} className="flex gap-3 px-4 py-3.5 [&+li]:border-t [&+li]:border-sep">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full ${cor}`}><Icon className="size-5" /></span>
              <span><b className="block text-[16px] font-semibold">{t}</b><span className="text-[14.5px] leading-snug text-label-2">{d}</span></span>
            </li>
          ))}
        </ul>

        {recentes.length > 0 && (
          <>
            <SectionLabel>Últimas pelo telefone</SectionLabel>
            <ul className="mx-4 overflow-hidden rounded-[22px] bg-surface">
              {recentes.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[15px] [&+li]:border-t [&+li]:border-sep">
                  <span><b className="block font-semibold">{TIPO[v.tipo]}</b><span className="text-[13.5px] text-label-2">{rotuloDia(new Date(v.criado_em))}, {horaBR(new Date(v.criado_em))}</span></span>
                  <span className={v.status === "encerrada" ? "text-brand-ink-soft font-semibold" : v.status === "sem_resposta" || v.status === "falhou" ? "text-warn font-semibold" : "text-label-2"}>{STATUS[v.status]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
