import { z } from "zod";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { admin } from "@/lib/auth/session";
import { diaBR } from "@/lib/datas";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** O idoso confirma (ou pula) um remédio de hoje, pela tela da Clara ou direto na notificação. */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const a = await aparelhoAtual();
    if (!a) return erro("Este celular não está ativado.", 401);
    if (!limitar("tomei:" + a.aparelhoId, 60, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = z
      .object({ horario: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), nome: z.string().min(1).max(80), status: z.enum(["tomou", "pulou"]).default("tomou") })
      .safeParse(await lerJson(req, 2000));
    if (!p.success) return erro("Dados inválidos.", 400);
    // só aceita remédios que a família cadastrou
    const r = (await a.store.remedios()).find((x) => x.horario === p.data.horario && x.nome === p.data.nome);
    if (!r) return erro("Remédio não encontrado.", 404);
    await admin.salvarTomada(a.ownerId, { dia: diaBR(new Date()), horario: r.horario, nome: r.nome, status: p.data.status });
    await a.store.auditar("remedio_" + p.data.status, { horario: r.horario });
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}
