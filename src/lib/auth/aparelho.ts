import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { admin } from "@/lib/auth/session";
import { sha256Hex, tokenValido } from "@/lib/security/crypto";
import type { Store } from "@/lib/store/types";

export const COOKIE_APARELHO = "td_aparelho";

export type SessaoAparelho = { aparelhoId: string; ownerId: string; nome: string; token: string; aceite: boolean; store: Store };

/** Celular do idoso identificado pelo cookie do link de ativação (ou null). */
export const aparelhoAtual = cache(async (): Promise<SessaoAparelho | null> => {
  const token = (await cookies()).get(COOKIE_APARELHO)?.value ?? "";
  if (!tokenValido(token)) return null;
  const a = await admin.aparelhoPorToken(sha256Hex(token));
  if (!a) return null;
  return { aparelhoId: a.id, ownerId: a.owner_id, nome: a.nome, token, aceite: Boolean(a.aceite_em), store: admin.storeDoDono(a.owner_id) };
});
