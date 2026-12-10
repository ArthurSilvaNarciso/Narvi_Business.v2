import { admin } from "@/lib/auth/session";
import { env, mode } from "@/lib/env";
import { erro, json } from "@/lib/http";
import { consultarAssinatura, statusMP } from "@/lib/integrations/mercadopago";
import { verificaAssinaturaMP } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

/**
 * Notificações do Mercado Pago sobre a assinatura.
 * 1) confere a assinatura HMAC (x-signature); 2) nunca confia no corpo: consulta a API do MP;
 * 3) só então atualiza o status no banco.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const corpo = await req.text();
  if (corpo.length > 20_000) return erro("Grande demais.", 413);
  let dados: { type?: string; data?: { id?: string } } = {};
  try { dados = JSON.parse(corpo || "{}"); } catch { return erro("JSON inválido.", 400); }
  const id = url.searchParams.get("data.id") ?? dados.data?.id ?? "";
  if (!verificaAssinaturaMP(env.mpWebhookSecret, req.headers.get("x-signature"), req.headers.get("x-request-id"), id))
    return erro("Assinatura inválida.", 401);
  if (!mode.mercadopago) return json({ ok: true, ignorado: "sem token" });
  const tipo = url.searchParams.get("type") ?? dados.type;
  if (tipo !== "subscription_preapproval" || !id) return json({ ok: true, ignorado: tipo });
  const a = await consultarAssinatura(id);
  if (!a || !/^[0-9a-f-]{36}$/i.test(a.external_reference)) return json({ ok: true, ignorado: "não encontrada" });
  const status = statusMP[a.status];
  if (status) await admin.definirAssinatura(a.external_reference, { status, mp_preapproval_id: a.id });
  return json({ ok: true });
}
