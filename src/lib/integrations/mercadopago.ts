import "server-only";
import { env, mode } from "@/lib/env";
import { PLANOS, type Plano } from "@/lib/types";

/**
 * Assinatura recorrente (Mercado Pago "preapproval").
 * O cliente é levado ao checkout do Mercado Pago (Pix ou cartão); o status volta pelo webhook.
 */
export async function criarAssinatura(ownerId: string, emailPagador: string, plano: Plano) {
  if (!mode.mercadopago) return { simulado: true as const };
  const p = PLANOS[plano];
  const r = await fetch("https://api.mercadopago.com/preapproval", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.mpToken}`, "content-type": "application/json", "X-Idempotency-Key": `${ownerId}-${plano}-${new Date().toISOString().slice(0, 13)}` },
    body: JSON.stringify({
      reason: `Tododia · Plano ${p.nome}`,
      external_reference: ownerId,
      payer_email: emailPagador,
      back_url: `${env.appUrl}/app/ajustes/plano?retorno=1`,
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: p.preco, currency_id: "BRL", free_trial: { frequency: 7, frequency_type: "days" } },
      status: "pending",
    }),
  });
  const j = (await r.json().catch(() => ({}))) as { id?: string; init_point?: string; message?: string };
  if (!r.ok || !j.init_point) throw new Error("Mercado Pago: " + (j.message ?? r.status));
  return { simulado: false as const, id: j.id!, url: j.init_point };
}

export async function consultarAssinatura(id: string) {
  const r = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${env.mpToken}` } });
  if (!r.ok) return null;
  return (await r.json()) as { id: string; status: string; external_reference: string; reason: string; auto_recurring?: { transaction_amount: number } };
}

export const statusMP: Record<string, "pendente" | "ativa" | "pausada" | "cancelada"> = {
  pending: "pendente", authorized: "ativa", paused: "pausada", cancelled: "cancelada",
};

/** Cancela a assinatura recorrente no Mercado Pago (o cliente cancela pelo próprio app). */
export async function cancelarAssinaturaMP(id: string) {
  if (!mode.mercadopago) return true;
  const r = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${env.mpToken}`, "content-type": "application/json" },
    body: JSON.stringify({ status: "cancelled" }),
  });
  if (!r.ok) throw new Error("Mercado Pago: " + r.status);
  return true;
}
