import "server-only";
import { env, mode } from "@/lib/env";

type Msg = { role: "user" | "assistant"; content: string };

/** Chamada à API de mensagens da Anthropic. Retorna null se não houver chave ou falhar. */
export async function claude(system: string, messages: Msg[], maxTokens = 220): Promise<string | null> {
  if (!mode.anthropic) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": env.anthropicKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: env.anthropicModel, max_tokens: maxTokens, system, messages }),
    });
    clearTimeout(t);
    if (!r.ok) {
      console.error("[anthropic]", r.status, (await r.text()).slice(0, 200));
      return null;
    }
    const j = (await r.json()) as { content?: { type: string; text?: string }[] };
    return j.content?.filter((c) => c.type === "text").map((c) => c.text).join("").trim() || null;
  } catch (e) {
    console.error("[anthropic] falha", (e as Error).message);
    return null;
  }
}

export type Fonte = { url: string; titulo: string };

/**
 * Pergunta com pesquisa na internet (ferramenta web_search da Anthropic).
 * Devolve o texto final e as fontes citadas. Cada pesquisa custa (US$ 10 a cada mil), então use `maxBuscas` baixo.
 */
export async function claudeComBusca(system: string, pergunta: string, local: { cidade?: string; uf?: string }, maxBuscas = 2): Promise<{ texto: string; fontes: Fonte[] } | null> {
  if (!mode.anthropic) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 40000);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": env.anthropicKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: env.anthropicModel,
        max_tokens: 700,
        system,
        messages: [{ role: "user", content: pergunta }],
        tools: [{
          type: "web_search_20250305", name: "web_search", max_uses: maxBuscas,
          user_location: { type: "approximate", country: "BR", timezone: "America/Sao_Paulo", ...(local.cidade ? { city: local.cidade } : {}), ...(local.uf ? { region: local.uf } : {}) },
        }],
      }),
    });
    clearTimeout(t);
    if (!r.ok) {
      console.error("[anthropic busca]", r.status, (await r.text()).slice(0, 200));
      return null;
    }
    const j = (await r.json()) as { content?: { type: string; text?: string; citations?: { url?: string; title?: string }[] }[] };
    const blocos = (j.content ?? []).filter((c) => c.type === "text");
    const fontes = blocos.flatMap((b) => b.citations ?? []).filter((c) => c.url?.startsWith("https://")).map((c) => ({ url: c.url!, titulo: (c.title ?? "").slice(0, 120) }));
    return { texto: blocos.map((b) => b.text ?? "").join("").trim(), fontes };
  } catch (e) {
    console.error("[anthropic busca] falha", (e as Error).message);
    return null;
  }
}
