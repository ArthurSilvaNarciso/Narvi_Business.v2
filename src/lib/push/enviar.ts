import "server-only";
import webpush from "web-push";
import { admin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import type { Aparelho, PushSub } from "@/lib/types";
import { endpointPermitido } from "./agenda";

type Vapid = { publicKey: string; privateKey: string };
let cache: Vapid | null = null;

/** Par de chaves VAPID: criado sozinho na primeira vez e guardado no banco (só o servidor lê). */
export async function vapid(): Promise<Vapid> {
  if (cache) return cache;
  const salvo = await admin.config("vapid");
  if (salvo) {
    try {
      cache = JSON.parse(salvo) as Vapid;
      return cache;
    } catch {
      /* gera de novo abaixo */
    }
  }
  const novo = webpush.generateVAPIDKeys();
  await admin.definirConfig("vapid", JSON.stringify(novo));
  // Se duas instâncias gerarem ao mesmo tempo, vale a que ficou gravada.
  cache = JSON.parse((await admin.config("vapid")) ?? JSON.stringify(novo)) as Vapid;
  return cache;
}

export type Toque = { titulo: string; corpo: string; url: string };

export async function tocarAparelho(a: Aparelho, toque: Toque): Promise<"ok" | "expirada" | "erro"> {
  if (!a.push || !endpointPermitido(a.push.endpoint)) return "erro";
  const v = await vapid();
  try {
    await webpush.sendNotification(a.push as PushSub, JSON.stringify(toque), {
      vapidDetails: { subject: env.appUrl.startsWith("https://") ? env.appUrl : "mailto:contato@tododia.app", publicKey: v.publicKey, privateKey: v.privateKey },
      TTL: 15 * 60,
      urgency: "high",
      topic: "clara",
      timeout: 8000,
    });
    return "ok";
  } catch (e) {
    const st = (e as { statusCode?: number }).statusCode;
    if (st === 404 || st === 410) {
      await admin.atualizarAparelho(a.id, { push: null });
      return "expirada";
    }
    console.error("[push]", st, (e as Error).message?.slice(0, 160));
    return "erro";
  }
}

/** Toca em todos os celulares ativos de uma família. Devolve quantos receberam. */
export async function tocarFamilia(aparelhos: Aparelho[], toque: Toque) {
  const r = await Promise.all(aparelhos.filter((a) => a.push).map((a) => tocarAparelho(a, toque)));
  return r.filter((x) => x === "ok").length;
}

export const toqueDaClara = (nome: string): Toque => ({
  titulo: "Clara está ligando",
  corpo: `${nome}, toque aqui para atender.`,
  url: "/c/chamada",
});
