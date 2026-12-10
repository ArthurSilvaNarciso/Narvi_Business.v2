import { AlertTriangle, BellRing, CheckCircle2, Lock, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Logo, LogoMark } from "@/components/Logo";
import { ButtonLink } from "@/components/ui";
import { PLANOS, type Plano } from "@/lib/types";

const PASSOS = [
  { Icon: Phone, t: "A Clara liga", d: "No horário combinado, o celular dela toca pelo app da Clara. Ela atende com um toque, conversa, conta como dormiu e confirma o remédio." },
  { Icon: MessageCircle, t: "Você recebe o resumo", d: "Logo depois, chega no seu celular e no WhatsApp: humor, sono, remédio e o que ela contou." },
  { Icon: BellRing, t: "Alerta na hora", d: "Se ela falar de queda ou dor, não atender ou apertar \"Preciso de ajuda\", toda a família é avisada na hora." },
];
const FAQ = [
  ["Ela vai saber que é uma inteligência artificial?", "Sim. A Clara se apresenta como assistente virtual da família desde a primeira ligação. Quem apresenta o serviço é você."],
  ["Precisa de aplicativo no celular dela?", "Não precisa baixar nada da loja. Você manda um link pelo WhatsApp, ela abre e toca em Ativar. Funciona em celular Android e iPhone com internet. Telefone fixo ainda não."],
  ["Ela precisa saber mexer no celular?", "Só atender. Na hora marcada o celular toca, ela toca em Atender e conversa falando, como numa ligação. Tem também um botão grande de Preciso de ajuda."],
  ["E se ela não atender?", "A Clara tenta mais 2 vezes, a cada 15 minutos. Sem resposta, você recebe um alerta no celular e no WhatsApp."],
  ["A Clara substitui o médico ou o SAMU?", "Não. A Clara é companhia e acompanhamento. Em emergência, ligue 192. Ela nunca orienta dose nem faz diagnóstico."],
  ["Como ficam os dados?", "Seguimos a LGPD: pedimos consentimento, guardamos com segurança e você pode baixar ou apagar tudo quando quiser."],
];

function Mock() {
  return (
    <div aria-hidden className="relative mx-auto w-[300px] rounded-[48px] bg-[#0b0b0f] p-[10px] shadow-[0_40px_80px_-30px_rgba(0,0,0,.45)]">
      <div className="overflow-hidden rounded-[39px] bg-[#f4f4f6] text-[#0b0b0f]">
        <div className="flex h-11 items-center justify-between px-7 text-[12px] font-semibold"><span>9:41</span><span className="h-5 w-20 rounded-full bg-[#0b0b0f]" /><span>100%</span></div>
        <div className="px-4 pb-5">
          <p className="text-[11px] font-medium text-[#5f5f66]">Bom dia, Marta</p>
          <p className="text-[24px] font-bold tracking-[-0.02em]">Dona Lúcia</p>
          <div className="mt-3 rounded-[18px] bg-white p-3.5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-[#e5f4ed] text-[#0a7f55]"><CheckCircle2 className="size-6" /></span>
              <div><p className="text-[10.5px] text-[#5f5f66]">Ligação de hoje</p><p className="text-[16px] font-semibold">Tudo bem</p><p className="text-[11px] text-[#5f5f66]">9h02 · 4 min de conversa</p></div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11.5px] font-semibold">
              <span className="flex h-9 items-center justify-center gap-1 rounded-full bg-[#0a7f55] text-white"><Phone className="size-3.5" />Ligar agora</span>
              <span className="flex h-9 items-center justify-center rounded-full bg-[#f0f0f3]">Ouvir exemplo</span>
            </div>
          </div>
          <p className="mt-4 mb-1.5 px-1 text-[10px] font-semibold tracking-[0.04em] text-[#5f5f66] uppercase">Último resumo</p>
          <div className="rounded-[18px] bg-white p-3.5 text-[12.5px] leading-relaxed">Dormiu bem, tomou a losartana às 8h e contou animada que o Pedrinho vem no domingo.</div>
          <div className="mt-2.5 flex items-start gap-2 rounded-[16px] bg-[#fff3df] p-3 text-[11.5px]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[#a35f00]" /><span><b>Atenção · terça</b><br />Comentou dor no joelho ao descer a escada.</span></div>
          <p className="mt-4 mb-1.5 px-1 text-[10px] font-semibold tracking-[0.04em] text-[#5f5f66] uppercase">Últimos 7 dias</p>
          <div className="grid grid-cols-7 gap-1 rounded-[18px] bg-white p-3 text-center text-[10px] font-semibold">
            {["Q", "S", "S", "D", "S", "T", "Q"].map((d, i) => (
              <span key={i} className="flex flex-col items-center gap-1 text-[#8e8e95]">{d}<i className={`grid size-6 place-items-center rounded-full not-italic ${i === 5 ? "bg-[#a35f00] text-white" : "bg-[#0a7f55] text-white"}`}>{4 + i}</i></span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const excluida = (await searchParams).conta === "excluida";
  return (
    <div className="bg-surface text-label">
      <header className="sticky top-0 z-20 border-b border-sep bg-surface/85 backdrop-blur-xl safe-t">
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
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-[13px] font-semibold text-brand-ink-soft">
            <ShieldCheck className="size-4" /> 7 dias grátis · sem cartão
          </p>
          <h1 className="text-[42px] leading-[1.04] font-bold tracking-[-0.035em] md:text-[60px]">Alguém liga para sua mãe todo dia.</h1>
          <p className="mt-5 max-w-[34ch] text-[19px] leading-relaxed text-label-2">
            A Clara conversa com quem você ama, lembra do remédio e te manda um resumo no celular e no WhatsApp. Se algo sair do normal, você sabe na hora.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/cadastro" size="lg">Começar teste grátis</ButtonLink>
            <ButtonLink href="#como-funciona" size="lg" variant="secondary">Como funciona</ButtonLink>
          </div>
          <p className="mt-5 text-[14px] text-label-3">Funciona no celular dela, Android ou iPhone. Nada para baixar da loja: é só abrir um link.</p>
        </div>
        <Mock />
      </section>

      <section id="como-funciona" className="bg-bg py-20">
        <div className="mx-auto max-w-[1120px] px-5">
          <h2 className="max-w-[18ch] text-[34px] leading-tight font-bold tracking-[-0.02em]">Cuidado de perto, mesmo de longe.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PASSOS.map(({ Icon, t, d }) => (
              <div key={t} className="rounded-[24px] bg-surface p-6">
                <span className="grid size-11 place-items-center rounded-[12px] bg-brand-soft text-brand-ink-soft"><Icon className="size-5" /></span>
                <h3 className="mt-5 text-[19px] font-semibold">{t}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-label-2">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-[1120px] px-5">
          <h2 className="text-[34px] font-bold tracking-[-0.02em]">Planos</h2>
          <p className="mt-2 text-[17px] text-label-2">Preço por pessoa acompanhada. Cancele quando quiser.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {(Object.keys(PLANOS) as Plano[]).map((k) => {
              const p = PLANOS[k];
              const dest = k === "familia";
              return (
                <div key={k} className={`flex flex-col rounded-[24px] p-6 ${dest ? "bg-[#0b0b0f] text-white" : "bg-bg"}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[19px] font-semibold">{p.nome}</h3>
                    {dest && <span className="rounded-full bg-brand px-2.5 py-0.5 text-[12px] font-semibold text-brand-ink">Mais escolhido</span>}
                  </div>
                  <p className="mt-4"><span className="num text-[40px] font-bold tracking-[-0.02em]">R$ {p.preco}</span><span className={dest ? "text-white/60" : "text-label-2"}> /mês</span></p>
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

      <section className="bg-bg py-20">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-5 md:grid-cols-2">
          <div>
            <h2 className="text-[34px] font-bold tracking-[-0.02em]">Segurança e privacidade</h2>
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
            <h2 className="text-[34px] font-bold tracking-[-0.02em]">Perguntas frequentes</h2>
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

      <section className="py-20 text-center">
        <div className="mx-auto max-w-[640px] px-5">
          <LogoMark size={56} />
          <h2 className="mt-6 text-[34px] font-bold tracking-[-0.02em]">Comece hoje. A primeira ligação é amanhã.</h2>
          <ButtonLink href="/cadastro" size="lg" className="mt-8">Criar conta grátis</ButtonLink>
        </div>
      </section>

      <footer className="border-t border-sep py-8 safe-b">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-5 text-[14px] text-label-2">
          <span>© {new Date().getFullYear()} Tododia · Narvi</span>
          <Link href="/termos" className="hover:text-label">Termos de Uso</Link>
          <Link href="/privacidade" className="hover:text-label">Privacidade</Link>
          <span className="ml-auto">Emergência: 192</span>
        </div>
      </footer>
    </div>
  );
}
