import { z } from "zod";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** O recado apareceu na tela da pessoa: a família vê "Lido". */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const a = await aparelhoAtual();
    if (!a) return erro("Este celular não está ativado.", 401);
    if (!limitar("lido:" + a.aparelhoId, 60, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = z.object({ id: z.string().uuid() }).safeParse(await lerJson(req, 200));
    if (!p.success) return erro("Dados inválidos.", 400);
    await a.store.marcarRecadoLido(p.data.id);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    return erro("Erro inesperado.", 500);
  }
}
