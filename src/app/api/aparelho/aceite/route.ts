import { z } from "zod";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { admin, ipCliente, ipHash } from "@/lib/auth/session";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { VERSAO_DADOS_SAUDE } from "@/lib/lgpd";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/**
 * A própria pessoa acompanhada concorda (ou não) em conversar com a Clara.
 * LGPD art. 11, I: dado de saúde exige consentimento específico do titular.
 */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const a = await aparelhoAtual();
    if (!a) return erro("Este celular não está ativado.", 401);
    if (!limitar("aceite:" + a.aparelhoId, 10, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = z.object({ aceito: z.boolean() }).safeParse(await lerJson(req, 200));
    if (!p.success) return erro("Dados inválidos.", 400);
    await a.store.registrarConsentimento({ tipo: "aceite_idoso", versao: VERSAO_DADOS_SAUDE, aceito: p.data.aceito }, await ipHash());
    await admin.atualizarAparelho(a.aparelhoId, { aceite_em: p.data.aceito ? new Date().toISOString() : null, ...(p.data.aceito ? {} : { push: null }) });
    await admin.registrarAcesso(p.data.aceito ? "aceite_idoso" : "recusa_idoso", a.ownerId, await ipCliente());
    await a.store.auditar(p.data.aceito ? "aceite_idoso" : "recusa_idoso", { aparelho: a.aparelhoId });
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}
