import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { admin } from "@/lib/auth/session";
import { sha256Hex, tokenValido } from "@/lib/security/crypto";
import type { Store } from "@/lib/store/types";

export const COOKIE_FAMILIAR = "td_familiar";

export type SessaoFamiliar = { familiarId: string; ownerId: string; nome: string; store: Store };

/** Familiar (irmão, neto) que acompanha pelo link, só leitura dos resumos. */
export const familiarAtual = cache(async (): Promise<SessaoFamiliar | null> => {
  const token = (await cookies()).get(COOKIE_FAMILIAR)?.value ?? "";
  if (!tokenValido(token)) return null;
  const f = await admin.familiarPorToken(sha256Hex(token));
  if (!f) return null;
  return { familiarId: f.id, ownerId: f.owner_id, nome: f.nome, store: admin.storeDoDono(f.owner_id) };
});
