/** Voz do próprio celular (grátis): a Clara lê em voz alta. */
export function vozClara() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const vs = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("pt"));
  const br = vs.filter((v) => v.lang.toLowerCase() === "pt-br");
  const pool = br.length ? br : vs;
  return pool.find((v) => /luciana|francisca|female|feminina|google/i.test(v.name)) ?? pool[0] ?? null;
}

export function falar(texto: string, aoComecar?: () => void, aoTerminar?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    aoTerminar?.();
    return;
  }
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = "pt-BR";
  u.voice = vozClara();
  u.rate = 0.92; // um pouco mais devagar: mais fácil de entender
  u.pitch = 1.05;
  u.onstart = () => aoComecar?.();
  u.onend = u.onerror = () => aoTerminar?.();
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export const pararFala = () => typeof window !== "undefined" && window.speechSynthesis?.cancel();
