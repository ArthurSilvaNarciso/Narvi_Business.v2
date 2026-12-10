import { NavBar, Notice } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { mode } from "@/lib/env";
import { PLANOS } from "@/lib/types";
import { CancelarForm, PlanoForm } from "../../forms";

export const metadata = { title: "Plano" };
const STATUS = { teste: "Teste grátis", pendente: "Aguardando pagamento", ativa: "Ativo", pausada: "Pausado", cancelada: "Cancelado" };

export default async function Page({ searchParams }: { searchParams: Promise<{ retorno?: string }> }) {
  const { store } = await exigirSessao();
  const a = await store.assinatura();
  const retorno = (await searchParams).retorno;
  return (
    <>
      <NavBar back="/app/ajustes" title="Plano e pagamento" />
      <div className="enter flex flex-col gap-4 px-4 pt-2">
        {a && (
          <div className="rounded-[22px] bg-surface p-5">
            <p className="text-[13px] text-label-2">Seu plano</p>
            <p className="font-display text-[26px] leading-tight font-[760]">
              {PLANOS[a.plano].nome} · <span className="text-label-2">{STATUS[a.status]}</span>
            </p>
            {a.status === "teste" && a.teste_ate && (
              <p className="mt-1 text-[14px] text-label-2">Grátis até {new Date(a.teste_ate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.</p>
            )}
          </div>
        )}
        {retorno && <Notice tone="ok" title="Recebemos seu retorno do Mercado Pago">O status do plano atualiza assim que o pagamento for confirmado.</Notice>}
        {!mode.mercadopago && <Notice title="Pagamento em modo de teste">O checkout real do Mercado Pago abre quando a chave estiver configurada.</Notice>}
        <PlanoForm atual={a?.plano ?? "familia"} />

        <section aria-labelledby="resumo-contrato" className="rounded-[22px] bg-surface p-5 text-[14.5px] leading-relaxed text-label-2">
          <h2 id="resumo-contrato" className="font-display mb-2 text-[20px] font-[720] text-label">Resumo do contrato</h2>
          <ul className="flex flex-col gap-1.5">
            <li>• Cobrança mensal no cartão ou Pix pelo Mercado Pago, no valor do plano escolhido. Sem taxa de adesão.</li>
            <li>• Os 7 primeiros dias são grátis. A primeira cobrança só acontece depois deles.</li>
            <li>• Cancele quando quiser, aqui mesmo, sem multa.</li>
            <li>• Arrependeu? Até 7 dias depois de pagar, devolvemos 100% (Código de Defesa do Consumidor, art. 49).</li>
            <li>• A Clara não é serviço médico nem de emergência. Emergência: 192.</li>
          </ul>
          <p className="mt-2">Leia os <a href="/termos" className="font-semibold text-brand underline">Termos de Uso</a> completos.</p>
        </section>

        {a && <CancelarForm jaCancelada={a.status === "cancelada"} />}
      </div>
    </>
  );
}
