import "server-only";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { sessao } from "@/lib/auth/session";
import type { Store } from "@/lib/store/types";

export type Contexto = { store: Store; chave: string; ownerId: string; origem: "familia" | "aparelho" };

/**
 * Quem está falando com a Clara:
 * - "familia": usuário logado fazendo uma ligação de teste;
 * - "aparelho": o celular do idoso, ativado pelo link (ligação de verdade).
 */
export async function contextoLigacao(modo: "familia" | "aparelho"): Promise<Contexto | null> {
  if (modo === "aparelho") {
    const a = await aparelhoAtual();
    // sem o aceite da própria pessoa, a Clara não conversa por este celular
    return a && a.aceite ? { store: a.store, chave: "ap:" + a.aparelhoId, ownerId: a.ownerId, origem: "aparelho" } : null;
  }
  const s = await sessao();
  return s ? { store: s.store, chave: s.usuario.id, ownerId: s.usuario.id, origem: "familia" } : null;
}
