import { NavBar, Notice } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { mode } from "@/lib/env";
import { PLANOS } from "@/lib/types";
import { PlanoForm } from "../../forms";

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
          <div className="rounded-[18px] bg-surface p-4 shadow-[var(--shadow)]">
            <p className="text-[13px] text-label-2">Seu plano</p>
            <p className="text-[20px] font-semibold">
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
      </div>
    </>
  );
}
