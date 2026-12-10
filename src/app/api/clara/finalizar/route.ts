import { z } from "zod";
import { contextoLigacao } from "@/lib/auth/contexto";
import { encerrarLigacao } from "@/lib/clara/encerrar";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { limitar } from "@/lib/security/ratelimit";
import { conversaSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Encerra a ligação: gera o resumo, grava e avisa a família no WhatsApp. */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const p = z
      .object({ falas: conversaSchema, duracao_seg: z.number().int().min(0).max(3600), atendeu: z.boolean(), modo: z.enum(["familia", "aparelho"]).default("familia") })
      .safeParse(await lerJson(req, 64_000));
    if (!p.success) return erro("Dados da ligação inválidos.", 400);
    const s = await contextoLigacao(p.data.modo);
    if (!s) return erro(p.data.modo === "aparelho" ? "Este celular não está ativado." : "Faça login.", 401);
    const real = s.origem === "aparelho";
    if (!limitar("finalizar:" + s.chave, real ? 8 : 20, 60 * 60 * 1000).ok) return erro("Muitas ligações seguidas. Tente mais tarde.", 429);
    const { falas, duracao_seg, atendeu } = p.data;
    const r = await encerrarLigacao({ store: s.store, ownerId: s.ownerId, real }, { falas, duracao_seg, atendeu, canal: "app" });
    if (!r) return erro("Cadastre a pessoa acompanhada primeiro.", 409);
    return json(r);
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}
