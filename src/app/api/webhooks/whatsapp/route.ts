import { env } from "@/lib/env";
import { erro, json } from "@/lib/http";
import { safeEqual, verificaAssinaturaMeta } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

/** Verificação do webhook pela Meta (configuração inicial). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const token = u.searchParams.get("hub.verify_token") ?? "";
  if (u.searchParams.get("hub.mode") === "subscribe" && env.waVerifyToken && safeEqual(token, env.waVerifyToken))
    return new Response(u.searchParams.get("hub.challenge") ?? "", { status: 200 });
  return erro("Proibido.", 403);
}

/** Status de entrega e respostas. Só aceita eventos assinados pela Meta. */
export async function POST(req: Request) {
  const corpo = await req.text();
  if (corpo.length > 100_000) return erro("Grande demais.", 413);
  if (!verificaAssinaturaMeta(env.waAppSecret, corpo, req.headers.get("x-hub-signature-256"))) return erro("Assinatura inválida.", 401);
  // Aqui entram: status de entrega (sent/delivered/read) e respostas "PARAR" para revogar consentimento.
  return json({ ok: true });
}
