import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env, isDemo } from "@/lib/env";
import { hashIp, hmacHex, safeEqual } from "@/lib/security/crypto";
import { demoAdmin, demoDb, demoStore } from "@/lib/store/demo";
import { supabaseAdmin, supabaseStore } from "@/lib/store/supabase";
import type { AdminStore, Store } from "@/lib/store/types";
import { supabaseUsuario } from "@/lib/supabase/server";
import type { Usuario } from "@/lib/types";

export const COOKIE_DEMO = "td_sessao";
const DURACAO = 60 * 60 * 24 * 14; // 14 dias

const segredo = () => env.sessionSecret || demoDb.segredo();

export function assinarSessao(uid: string, ate = Math.floor(Date.now() / 1000) + DURACAO) {
  const base = `${uid}.${ate}`;
  return `${base}.${hmacHex(segredo(), base)}`;
}
export function lerSessao(valor: string | undefined): string | null {
  if (!valor) return null;
  const [uid, ate, sig] = valor.split(".");
  if (!uid || !ate || !sig) return null;
  if (!safeEqual(sig, hmacHex(segredo(), `${uid}.${ate}`))) return null;
  if (Number(ate) < Date.now() / 1000) return null;
  return uid;
}

export async function gravarSessaoDemo(uid: string) {
  (await cookies()).set(COOKIE_DEMO, assinarSessao(uid), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DURACAO,
  });
}

export type Sessao = { usuario: Usuario; store: Store };

/** Usuário logado (ou null). Memorizado por requisição. */
export const sessao = cache(async (): Promise<Sessao | null> => {
  if (isDemo) {
    const uid = lerSessao((await cookies()).get(COOKIE_DEMO)?.value);
    const u = uid ? demoDb.usuarioPorId(uid) : null;
    return u ? { usuario: { id: u.id, email: u.email }, store: demoStore(u.id) } : null;
  }
  const sb = await supabaseUsuario();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  return { usuario: { id: data.user.id, email: data.user.email ?? "" }, store: supabaseStore(sb, data.user.id) };
});

export async function exigirSessao(): Promise<Sessao> {
  const s = await sessao();
  if (!s) redirect("/entrar");
  return s;
}

export const admin: AdminStore = isDemo ? demoAdmin : supabaseAdmin;

export async function ipCliente() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}
export async function ipHash() {
  return hashIp(await ipCliente());
}
