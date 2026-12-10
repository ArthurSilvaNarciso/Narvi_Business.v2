import Link from "next/link";
import { redirect } from "next/navigation";
import { exigirSessao, ipHash } from "@/lib/auth/session";
import { VERSAO_PRIVACIDADE, VERSAO_TERMOS } from "@/lib/lgpd";
import { ContatosForm, IdosoForm, RemediosForm } from "../forms";

export const metadata = { title: "Primeiros passos" };

const PASSOS = [
  { t: "Quem vai receber as ligações?", s: "Essas informações ajudam a Clara a conversar com carinho." },
  { t: "Quais remédios ela toma?", s: "A Clara lembra na ligação do horário. Você pode pular e cadastrar depois." },
  { t: "Quem recebe os resumos?", s: "Depois de cada ligação, enviamos um resumo no WhatsApp." },
];

export default async function BoasVindas({ searchParams }: { searchParams: Promise<{ passo?: string }> }) {
  const { store } = await exigirSessao();
  const [idoso, remedios, contatos, perfil, consents] = await Promise.all([store.idoso(), store.remedios(), store.contatos(), store.perfil(), store.consentimentos()]);
  // Conta confirmada por e-mail (Supabase): registra o aceite feito no cadastro.
  if (!consents.some((c) => c.tipo === "termos")) {
    const ip = await ipHash();
    await store.registrarConsentimento({ tipo: "termos", versao: VERSAO_TERMOS, aceito: true }, ip);
    await store.registrarConsentimento({ tipo: "privacidade", versao: VERSAO_PRIVACIDADE, aceito: true }, ip);
  }
  let passo = Number((await searchParams).passo ?? (idoso ? 2 : 1));
  if (passo > 1 && !idoso) passo = 1;
  if (passo > 3 || passo < 1) redirect("/app");
  const P = PASSOS[passo - 1];

  return (
    <main className="enter px-5 pt-6 pb-10 safe-t">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-label={`Passo ${passo} de 3`}>
          {[1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= passo ? "bg-brand" : "bg-sep"}`} />)}
        </div>
        {passo === 2 && <Link href="/app/boas-vindas?passo=3" className="text-[15px] font-medium text-brand">Pular</Link>}
      </div>
      <p className="text-[14px] font-medium text-label-2">Passo {passo} de 3</p>
      <h1 className="mt-1 text-[28px] leading-tight font-bold tracking-[-0.02em]">{P.t}</h1>
      <p className="mt-2 mb-7 text-[16px] text-label-2">{P.s}</p>
      {passo === 1 && <IdosoForm idoso={idoso} proximo="/app/boas-vindas?passo=2" />}
      {passo === 2 && <RemediosForm remedios={remedios} onboarding />}
      {passo === 3 && <ContatosForm contatos={contatos} padrao={perfil ? { nome: perfil.nome.split(" ")[0], whatsapp: perfil.whatsapp } : undefined} onboarding />}
    </main>
  );
}
