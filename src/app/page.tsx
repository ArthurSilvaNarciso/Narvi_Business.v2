import { BellRing, Check, CheckCircle2, Lock, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Clara } from "@/components/Clara";
import { Logo } from "@/components/Logo";
import { ButtonLink } from "@/components/ui";
import { empresa } from "@/lib/lgpd";
import { PLANOS, type Plano } from "@/lib/types";

const PASSOS = [
  { hora: "9h00", cor: "bg-sol-soft", ic: "bg-sol-vivo text-[#3a2600]", Icon: Phone, t: "A Clara liga", d: "O celular dela toca. Um toque e elas conversam: sono, remédio, novidades." },
  { hora: "9h05", cor: "bg-ceu-soft", ic: "bg-ceu text-white", Icon: MessageCircle, t: "Você recebe o resumo", d: "Chega no seu celular: humor, remédio e o que ela contou." },
  { hora: "Na hora", cor: "bg-terra-soft", ic: "bg-terra text-white", Icon: BellRing, t: "Alerta se algo sair do normal", d: "Queda, dor, ligação sem resposta ou o botão de ajuda: a família toda é avisada." },
];
const FAQ = [
  ["Ela vai saber que é uma inteligência artificial?", "Sim. A Clara se apresenta como assistente virtual da família desde a primeira ligação. Quem apresenta o serviço é você."],
  ["Precisa de aplicativo no celular dela?", "Não precisa baixar nada da loja. Você manda um link pelo WhatsApp, ela abre e toca em Ativar. Funciona em celular Android e iPhone com internet. Telefone fixo ainda não."],
  ["Ela precisa saber mexer no celular?", "Só atender. Na hora marcada o celular toca, ela toca em Atender e conversa falando, como numa ligação. Tem também um botão grande de Preciso de ajuda."],
  ["E se ela não atender?", "A Clara tenta mais 2 vezes, a cada 15 minutos. Sem resposta, você recebe um alerta no celular e no WhatsApp."],
  ["A Clara substitui o médico ou o SAMU?", "Não. A Clara é companhia e acompanhamento. Em emergência, ligue 192. Ela nunca orienta dose nem faz diagnóstico."],
  ["Como ficam os dados?", "Seguimos a LGPD: pedimos consentimento, guardamos com segurança e você pode baixar ou apagar tudo quando quiser."],
];

/** Ilustração do topo: a folhinha do dia, com a Clara falando. */
function Folhinha() {
  return (
    <div aria-hidden className="relative mx-auto h-[440px] w-full max-w-[420px]">
      <div className="absolute inset-x-0 top-16 h-[300px] rounded-full bg-[#ffe7a8] blur-3xl opacity-70" />
      <div className="absolute inset-x-8 top-10 h-[330px] rotate-[-5deg] rounded-[28px] bg-[#cfe0ff]" />
      <div className="absolute inset-x-5 top-6 h-[340px] rotate-[3deg] rounded-[28px] bg-[#fde3d6]" />
      <div className="absolute inset-x-2 top-0 overflow-hidden rounded-[28px] bg-white text-[#121412] shadow-[0_30px_60px_-30px_rgba(18,20,18,.45)]">
        <div className="flex items-center justify-between bg-[#0a3d2a] px-6 py-2.5 text-[14px] font-semibold text-white">
          <span className="flex gap-2"><i className="size-3 rounded-full bg-[#f3efe7]" /><i className="size-3 rounded-full bg-[#f3efe7]" /></span>
          Dezembro
          <span className="flex gap-2"><i className="size-3 rounded-full bg-[#f3efe7]" /><i className="size-3 rounded-full bg-[#f3efe7]" /></span>
        </div>
        <div className="px-6 pt-5 text-center">
          <p className="font-display num text-[150px] leading-[0.8] font-[820]">10</p>
          <p className="mt-3 text-[17px] font-medium text-[#5a5f5a]">Quinta-feira</p>
        </div>
        <div className="picote mt-5 bg-[#dff0e5] px-6 pt-5 pb-5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-[#0e7a4e] text-white"><Check className="size-5" strokeWidth={3} /></span>
            <div>
              <p className="font-display text-[24px] leading-none font-[760] text-[#0e7a4e]">Tudo bem</p>
              <p className="mt-1 text-[13.5px] text-[#5a5f5a]">Clara falou com Dona Lúcia às 9h02</p>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-1 left-0 flex items-end gap-2 sm:-left-6">
        <Clara size={84} />
        <p className="mb-6 max-w-[220px] rounded-[20px] rounded-bl-[6px] bg-[#0a3d2a] px-4 py-3 text-[15px] leading-snug text-white shadow-lg">Bom dia, Dona Lúcia! Já tomou a losartana?</p>
      </div>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const excluida = (await searchParams).conta === "excluida";
  const e = empresa();
  return (
    <div className="bg-bg text-label">
      <header className="sticky top-0 z-20 bg-bg/85 backdrop-blur-xl safe-t">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-4 px-5">
          <Logo />
          <nav className="ml-auto flex items-center gap-1">
            <Link href="/entrar" className="rounded-full px-4 py-2 text-[15px] font-medium hover:bg-surface-2">Entrar</Link>
            <ButtonLink href="/cadastro" size="sm">Começar grátis</ButtonLink>
          </nav>
        </div>
      </header>

      {excluida && <p className="bg-brand-soft px-5 py-3 text-center text-[14px] text-brand-ink-soft">Sua conta e seus dados foram excluídos.</p>}

      <section className="mx-auto grid max-w-[1120px] items-center gap-12 px-5 pt-14 pb-20 md:grid-cols-[1.1fr_1fr] md:pt-20">
        <div>
          <h1 className="font-display text-[52px] leading-[0.95] font-[780] md:text-[76px]">Alguém liga para sua mãe <span className="relative whitespace-nowrap text-brand"><span aria-hidden className="absolute inset-x-0 bottom-[0.06em] -z-0 h-[0.32em] rounded-full bg-sol-vivo/60" /><span className="relative">todo dia.</span></span></h1>
          <p className="mt-5 max-w-[34ch] text-[19px] leading-relaxed text-label-2">
            A Clara conversa, lembra do remédio e te conta como foi. Se algo sair do normal, você sabe na hora.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/cadastro" size="lg">Começar teste grátis</ButtonLink>
            <ButtonLink href="#como-funciona" size="lg" variant="secondary">Como funciona</ButtonLink>
          </div>
          <ul className="mt-6 flex flex-wrap gap-2 text-[14px] font-semibold">
            <li className="rounded-full bg-sol-soft px-3.5 py-1.5 text-sol">7 dias grátis, sem cartão</li>
            <li className="rounded-full bg-ceu-soft px-3.5 py-1.5 text-ceu">Sem baixar nada</li>
            <li className="rounded-full bg-brand-soft px-3.5 py-1.5 text-brand-ink-soft">Dados protegidos (LGPD)</li>
          </ul>
        </div>
        <Folhinha />
      </section>

      <section id="como-funciona" className="bg-surface py-20">
        <div className="mx-auto max-w-[1120px] px-5">
          <h2 className="font-display max-w-[16ch] text-[44px] leading-[1] font-[760]">Um dia com a Clara</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {PASSOS.map(({ hora, cor, ic, Icon, t, d }) => (
              <li key={t} className={`rounded-[26px] p-6 ${cor}`}>
                <div className="flex items-center justify-between">
                  <span className="font-display num text-[44px] leading-none font-[800]">{hora}</span>
                  <span className={`grid size-12 place-items-center rounded-full ${ic}`}><Icon className="size-5" /></span>
                </div>
                <h3 className="mt-6 text-[19px] font-semibold">{t}</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-label-2">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-[1120px] px-5">
          <h2 className="font-display text-[44px] leading-[1] font-[760]">Planos</h2>
          <p className="mt-2 text-[17px] text-label-2">Preço por pessoa acompanhada. Cancele quando quiser.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {(Object.keys(PLANOS) as Plano[]).map((k) => {
              const p = PLANOS[k];
              const dest = k === "familia";
              return (
                <div key={k} className={`flex flex-col rounded-[26px] p-6 ${dest ? "bg-[#0a3d2a] text-white ring-4 ring-sol-vivo/70" : "bg-surface"}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[19px] font-semibold">{p.nome}</h3>
                    {dest && <span className="rounded-full bg-sol-vivo px-2.5 py-0.5 text-[12px] font-bold text-[#3a2600]">Mais escolhido</span>}
                  </div>
                  <p className="mt-4"><span className="font-display num text-[52px] leading-none font-[800]">R$ {p.preco}</span><span className={dest ? "text-white/60" : "text-label-2"}> /mês</span></p>
                  <ul className={`mt-5 mb-7 flex flex-col gap-2.5 text-[15px] ${dest ? "text-white/80" : "text-label-2"}`}>
                    {p.itens.map((i) => <li key={i} className="flex gap-2"><CheckCircle2 className={`mt-0.5 size-[18px] shrink-0 ${dest ? "text-[#2fd08f]" : "text-brand"}`} />{i}</li>)}
                  </ul>
                  <ButtonLink href="/cadastro" variant={dest ? "primary" : "secondary"} className="mt-auto">Testar 7 dias grátis</ButtonLink>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface py-20">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-5 md:grid-cols-2">
          <div>
            <h2 className="font-display text-[44px] leading-[1] font-[760]">Segurança e privacidade</h2>
            <ul className="mt-6 flex flex-col gap-4 text-[16px] text-label-2">
              <li className="flex gap-3"><Lock className="mt-0.5 size-5 shrink-0 text-brand" />Cada família só acessa os próprios dados. Tudo criptografado no envio e no armazenamento.</li>
              <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" />Consentimento registrado da família e da pessoa acompanhada, conforme a LGPD.</li>
              <li className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" />Baixe ou apague todos os seus dados a qualquer momento, direto no app.</li>
            </ul>
            <p className="mt-8 rounded-[18px] bg-surface p-5 text-[15px] text-label-2">
              <b className="text-label">A Clara não é serviço de emergência.</b> Em caso de emergência, ligue para o SAMU: 192.
            </p>
          </div>
          <div>
            <h2 className="font-display text-[44px] leading-[1] font-[760]">Perguntas frequentes</h2>
            <div className="mt-6 flex flex-col">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-b border-sep py-4">
                  <summary className="cursor-pointer list-none text-[17px] font-semibold marker:hidden">{q}</summary>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-label-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16">
        <div className="mx-auto max-w-[1080px] rounded-[36px] bg-[#0a3d2a] px-6 py-14 text-center text-white">
          <Clara size={72} className="mx-auto" />
          <h2 className="font-display mx-auto mt-6 max-w-[18ch] text-[44px] leading-[1] font-[760]">Comece hoje. A primeira ligação é amanhã.</h2>
          <Link href="/cadastro" className="mt-8 inline-flex h-14 items-center justify-center rounded-full bg-[#f2b233] px-7 text-[17px] font-semibold text-[#2a1d00] transition active:scale-[0.98] hover:brightness-105">Criar conta grátis</Link>
        </div>
      </section>

      <footer className="border-t border-sep py-8 safe-b">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-5 text-[14px] text-label-2">
          <span>© {new Date().getFullYear()} Tododia · {e.razao}{e.cnpj ? ` · CNPJ ${e.cnpj}` : ""}</span>
          <Link href="/termos" className="hover:text-label">Termos de Uso</Link>
          <Link href="/privacidade" className="hover:text-label">Privacidade</Link>
          <Link href="/ajuda" className="hover:text-label">Ajuda</Link>
          <span className="ml-auto">Emergência: 192</span>
        </div>
      </footer>
    </div>
  );
}
