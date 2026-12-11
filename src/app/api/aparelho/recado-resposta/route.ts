import { z } from "zod";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { avisarFamilia } from "@/lib/push/enviar";
import { RESPOSTAS } from "@/lib/recados/respostas";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** A pessoa responde o recado com um toque; quem escreveu recebe o aviso no celular. */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const a = await aparelhoAtual();
    if (!a) return erro("Este celular não está ativado.", 401);
    if (!a.aceite) return erro("Falta o seu aceite.", 403);
    if (!limitar("resposta:" + a.aparelhoId, 20, 60 * 60 * 1000).ok) return erro("Muitas tentativas.", 429);
    const p = z.object({ id: z.string().uuid(), resposta: z.enum(RESPOSTAS) }).safeParse(await lerJson(req, 300));
    if (!p.success) return erro("Dados inválidos.", 400);
    const r = await a.store.responderRecado(p.data.id, p.data.resposta);
    if (!r) return erro("Esse recado já foi respondido.", 409);
    const idoso = await a.store.idoso();
    const nome = idoso ? nomeCurto(idoso) : "Ela";
    await avisarFamilia(a.store, { titulo: `${nome} respondeu`, corpo: `“${p.data.resposta}” ao seu recado: ${r.texto.slice(0, 80)}`, url: "/app/recados", tag: "resposta" }).catch(() => 0);
    await a.store.auditar("recado_respondido", { resposta: p.data.resposta });
    return json({ ok: true, autor: r.autor });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}
