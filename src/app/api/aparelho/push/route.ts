import { z } from "zod";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { admin } from "@/lib/auth/session";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { endpointPermitido } from "@/lib/push/agenda";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

const b64 = z.string().regex(/^[A-Za-z0-9_-]+=*$/);
const assinaturaPush = z.object({
  endpoint: z.string().url().max(1000).refine(endpointPermitido, "Serviço de notificação não reconhecido."),
  keys: z.object({ p256dh: b64.min(40).max(200), auth: b64.min(10).max(60) }),
});

/** O celular do idoso registra (ou remove) o canal de notificações por onde a Clara "liga". */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const a = await aparelhoAtual();
    if (!a) return erro("Este celular não está ativado.", 401);
    if (!a.aceite) return erro("Falta a pessoa concordar em receber as ligações.", 403);
    if (!limitar("push:" + a.aparelhoId, 10, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = assinaturaPush.safeParse(await lerJson(req, 4000));
    if (!p.success) return erro(p.error.issues[0]?.message ?? "Dados inválidos.", 400);
    const push = { endpoint: p.data.endpoint, keys: p.data.keys };
    await admin.atualizarAparelho(a.aparelhoId, { push, ativado_em: new Date().toISOString(), visto_em: new Date().toISOString() });
    await a.store.auditar("aparelho_ativado", { aparelho: a.aparelhoId });
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}

export async function DELETE(req: Request) {
  if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
  const a = await aparelhoAtual();
  if (!a) return erro("Este celular não está ativado.", 401);
  await admin.atualizarAparelho(a.aparelhoId, { push: null });
  return json({ ok: true });
}
