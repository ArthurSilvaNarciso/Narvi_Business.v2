/**
 * Limite de tentativas por janela de tempo (memória da instância).
 * Em produção com várias instâncias, troque por Upstash Redis (ver README).
 */
type Balde = { n: number; ate: number };
const baldes = new Map<string, Balde>();

export function limitar(chave: string, max: number, janelaMs: number, agora = Date.now()) {
  const b = baldes.get(chave);
  if (!b || b.ate <= agora) {
    baldes.set(chave, { n: 1, ate: agora + janelaMs });
    if (baldes.size > 5000) limpar(agora);
    return { ok: true, restantes: max - 1, reiniciaEm: janelaMs };
  }
  b.n += 1;
  return { ok: b.n <= max, restantes: Math.max(0, max - b.n), reiniciaEm: b.ate - agora };
}

function limpar(agora: number) {
  for (const [k, b] of baldes) if (b.ate <= agora) baldes.delete(k);
}

export function _resetLimites() {
  baldes.clear();
}
