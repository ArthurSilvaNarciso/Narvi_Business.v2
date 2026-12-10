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
