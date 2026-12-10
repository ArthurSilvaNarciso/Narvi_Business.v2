import { z } from "zod";
import { familiarAtual } from "@/lib/auth/familiar";
import { admin } from "@/lib/auth/session";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { endpointPermitido } from "@/lib/push/agenda";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

const b64 = z.string().regex(/^[A-Za-z0-9_-]+=*$/);
const assinatura = z.object({
  endpoint: z.string().url().max(1000).refine(endpointPermitido, "Serviço de notificação não reconhecido."),
  keys: z.object({ p256dh: b64.min(40).max(200), auth: b64.min(10).max(60) }),
});

/** O familiar liga os alertas no celular dele. */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const f = await familiarAtual();
    if (!f) return erro("Link de familiar inválido.", 401);
    if (!limitar("fam-push:" + f.familiarId, 10, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = assinatura.safeParse(await lerJson(req, 4000));
    if (!p.success) return erro(p.error.issues[0]?.message ?? "Dados inválidos.", 400);
    await admin.atualizarFamiliar(f.familiarId, { push: { endpoint: p.data.endpoint, keys: p.data.keys }, visto_em: new Date().toISOString() });
    await f.store.auditar("familiar_alertas_ligados", { familiar: f.familiarId });
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}

export async function DELETE(req: Request) {
  if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
  const f = await familiarAtual();
  if (!f) return erro("Link de familiar inválido.", 401);
  await admin.atualizarFamiliar(f.familiarId, { push: null });
  return json({ ok: true });
}
