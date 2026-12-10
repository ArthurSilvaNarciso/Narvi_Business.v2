import "server-only";
import webpush from "web-push";
import { admin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import type { Store } from "@/lib/store/types";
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

export type Toque = {
  titulo: string;
  corpo: string;
  url: string;
  tag?: string;
  insistente?: boolean;
  acoes?: { action: string; title: string }[];
  dados?: Record<string, string>;
};

/** Envia uma notificação para um celular. "expirada" = o celular desativou (apagar o registro). */
export async function enviarPush(sub: PushSub, toque: Toque): Promise<"ok" | "expirada" | "erro"> {
  if (!endpointPermitido(sub.endpoint)) return "erro";
  const v = await vapid();
  try {
    await webpush.sendNotification(sub, JSON.stringify(toque), {
      vapidDetails: { subject: env.appUrl.startsWith("https://") ? env.appUrl : "mailto:contato@tododia.app", publicKey: v.publicKey, privateKey: v.privateKey },
      TTL: 15 * 60,
      urgency: "high",
      topic: (toque.tag ?? "clara").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "clara",
      timeout: 8000,
    });
    return "ok";
  } catch (e) {
    const st = (e as { statusCode?: number }).statusCode;
    if (st === 404 || st === 410) return "expirada";
    console.error("[push]", st, (e as Error).message?.slice(0, 160));
    return "erro";
  }
}

export async function tocarAparelho(a: Aparelho, toque: Toque) {
  if (!a.push) return "erro" as const;
  const r = await enviarPush(a.push, toque);
  if (r === "expirada") await admin.atualizarAparelho(a.id, { push: null });
  return r;
}

/** Toca em todos os celulares ativos do idoso. Devolve quantos receberam. */
export async function tocarFamilia(aparelhos: Aparelho[], toque: Toque) {
  const r = await Promise.all(aparelhos.filter((a) => a.push).map((a) => tocarAparelho(a, toque)));
  return r.filter((x) => x === "ok").length;
}

/** Avisa os celulares da família que ligaram os alertas no app. Devolve quantos receberam. */
export async function avisarFamilia(store: Store, toque: Toque) {
  const lista = await store.pushesFamilia().catch(() => []);
  let ok = 0;
  for (const f of lista) {
    const r = await enviarPush(f.push, toque);
    if (r === "ok") ok++;
    if (r === "expirada") await store.removerPushFamilia(f.push.endpoint).catch(() => {});
  }
  // irmãos e netos que acompanham pelo link
  for (const f of (await store.familiares().catch(() => [])).filter((x) => x.push)) {
    const r = await enviarPush(f.push!, toque.url.startsWith("/app") ? { ...toque, url: "/f" } : toque);
    if (r === "ok") ok++;
    if (r === "expirada") await admin.atualizarFamiliar(f.id, { push: null }).catch(() => {});
  }
  return ok;
}

export const toqueDaClara = (nome: string): Toque => ({
  titulo: "Clara está ligando",
  corpo: `${nome}, toque aqui para atender.`,
  url: "/c/chamada",
  tag: "clara",
  insistente: true,
  acoes: [{ action: "atender", title: "Atender" }],
});

export const toqueRemedio = (r: { nome: string; horario: string }, dia: string): Toque => ({
  titulo: "Hora do remédio",
  corpo: `${r.nome}. Depois de tomar, toque em "Já tomei".`,
  url: "/c",
  tag: `remedio-${r.horario.replace(":", "")}`,
  insistente: true,
  acoes: [{ action: "tomei", title: "Já tomei" }],
  dados: { dia, horario: r.horario, nome: r.nome },
});
