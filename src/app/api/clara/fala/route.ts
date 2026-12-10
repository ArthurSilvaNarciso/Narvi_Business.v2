import { z } from "zod";
import { contextoLigacao } from "@/lib/auth/contexto";
import { ipCliente } from "@/lib/auth/session";
import { falaRoteiro, promptClara } from "@/lib/clara/engine";
import { memoriaParaPrompt } from "@/lib/clara/memoria";
import { erro, ErroHttp, json, lerJson, mesmaOrigem } from "@/lib/http";
import { claude } from "@/lib/integrations/anthropic";
import { limitar } from "@/lib/security/ratelimit";
import { conversaSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Próxima fala da Clara numa ligação de teste. */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const p = z.object({ falas: conversaSchema, modo: z.enum(["familia", "aparelho"]).default("familia") }).safeParse(await lerJson(req));
    if (!p.success) return erro("Conversa inválida.", 400);
    const s = await contextoLigacao(p.data.modo);
    if (!s) return erro(p.data.modo === "aparelho" ? "Este celular não está ativado." : "Faça login.", 401);
    if (!limitar("fala:" + s.chave, 40, 10 * 60 * 1000).ok || !limitar("fala-ip:" + (await ipCliente()), 80, 10 * 60 * 1000).ok)
      return erro("Muitas mensagens em pouco tempo. Aguarde um pouco.", 429);
    const [idoso, remedios, contatos] = await Promise.all([s.store.idoso(), s.store.remedios(), s.store.contatos()]);
    if (!idoso) return erro("Cadastre a pessoa acompanhada primeiro.", 409);
    const falas = p.data.falas;

    const msgs = [
      { role: "user" as const, content: "(A ligação foi atendida. Diga sua primeira fala.)" },
      ...falas.map((f) => ({ role: f.quem === "clara" ? ("assistant" as const) : ("user" as const), content: f.texto })),
    ];
    // a API exige alternância: junta mensagens seguidas do mesmo papel
    const alternadas = msgs.reduce<typeof msgs>((acc, m) => {
      const ult = acc[acc.length - 1];
      if (ult && ult.role === m.role) ult.content += "\n" + m.content;
      else acc.push({ ...m });
      return acc;
    }, []);
    if (alternadas[alternadas.length - 1].role !== "user") alternadas.push({ role: "user", content: "(silêncio)" });

    // recados da família das últimas 24 h: a Clara conta logo no começo
    const recados = (await s.store.recados(5)).filter((r) => Date.now() - Date.parse(r.criado_em) < 864e5).reverse();
    const [memorias, novidades] = await Promise.all([s.store.memorias(), s.store.novidades(5)]);
    const novs = novidades.filter((n) => !n.contada_em).slice(0, 2);
    const extra = [
      memorias.length ? `O que você já sabe sobre ela (use com naturalidade, sem listar): ${memoriaParaPrompt(memorias)}.` : "",
      novs.length ? `Novidades que você pesquisou para contar quando couber, dizendo a fonte: ${novs.map((n) => `"${n.texto}" (fonte: ${n.fonte_nome})`).join("; ")}.` : "",
    ].filter(Boolean).join("\n");
    const ia = await claude(promptClara(idoso, remedios, contatos, new Date(), recados) + (extra ? "\n" + extra : ""), alternadas);
    const texto = (ia ?? falaRoteiro(idoso, remedios, contatos, falas, undefined, recados)).replace(/[*_#`]/g, "").slice(0, 400);
    return json({ texto: texto.replace("[FIM]", "").trim(), fim: texto.includes("[FIM]"), fonte: ia ? "ia" : "roteiro" });
  } catch (e) {
    if (e instanceof ErroHttp) return erro(e.message, e.status);
    console.error(e);
    return erro("Erro inesperado.", 500);
  }
}
