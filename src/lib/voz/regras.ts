/** Regras puras da ligação telefônica (testadas em tests/unit). */

const semAcento = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** A resposta da pessoa à pergunta "Posso ligar todo dia?". O "não" é conferido primeiro: "não pode" não vira sim. */
export function entendeAceite(fala: string): "sim" | "nao" | "?" {
  const s = semAcento(fala)
    // jeitos de dizer sim que têm "não" no meio
    .replace(/nao tem problema|nao me importo|por que nao|porque nao|nao vejo problema|nao custa nada/g, "pode");
  if (/(^|\s)(nao|nem)\b|para de ligar|nunca/.test(s)) return "nao";
  if (/\b(sim|pode|claro|ta bom|tudo bem|aceito|quero|ok|okay|com certeza|uhum|aham|isso|gostaria|seria bom)\b/.test(s)) return "sim";
  return "?";
}

/** Ligação passou de 12 minutos: a Clara se despede. */
export function fimPorTempo(atendidaEm: string | null, agora: Date) {
  return Boolean(atendidaEm && agora.getTime() - Date.parse(atendidaEm) > 12 * 60 * 1000);
}
