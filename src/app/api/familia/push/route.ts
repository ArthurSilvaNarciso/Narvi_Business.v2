import { z } from "zod";
import { sessao } from "@/lib/auth/session";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { endpointPermitido } from "@/lib/push/agenda";
import { enviarPush } from "@/lib/push/enviar";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

const b64 = z.string().regex(/^[A-Za-z0-9_-]+=*$/);
const assinatura = z.object({
  endpoint: z.string().url().max(1000).refine(endpointPermitido, "Serviço de notificação não reconhecido."),
  keys: z.object({ p256dh: b64.min(40).max(200), auth: b64.min(10).max(60) }),
});

/** Liga os alertas no celular de quem está logado (alternativa grátis ao WhatsApp). */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const s = await sessao();
    if (!s) return erro("Faça login.", 401);
    if (!limitar("fpush:" + s.usuario.id, 10, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = assinatura.safeParse(await lerJson(req, 4000));
    if (!p.success) return erro(p.error.issues[0]?.message ?? "Dados inválidos.", 400);
    if ((await s.store.pushesFamilia()).length >= 10) return erro("Limite de 10 celulares com alertas.", 409);
    const push = { endpoint: p.data.endpoint, keys: p.data.keys };
    await s.store.salvarPushFamilia(push);
    await s.store.auditar("alertas_celular_ligados");
    // confirmação imediata
    await enviarPush(push, { titulo: "Alertas ligados", corpo: "Você vai receber aqui os avisos da Clara.", url: "/app", tag: "boas-vindas" });
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}

export async function DELETE(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const s = await sessao();
    if (!s) return erro("Faça login.", 401);
    const p = z.object({ endpoint: z.string().url().max(1000) }).safeParse(await lerJson(req, 2000));
    if (!p.success) return erro("Dados inválidos.", 400);
    await s.store.removerPushFamilia(p.data.endpoint);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    return erro("Erro inesperado.", 500);
  }
}
