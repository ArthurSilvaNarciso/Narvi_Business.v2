import type { Chamada } from "@/lib/types";

/** Regras da ligação diária (puras, testadas em tests/unit). */
export const AGENDA = {
  maxTentativas: 3,
  intervaloMin: 15, // entre uma tentativa e outra
  janelaMin: 180, // depois do horário, até quando ainda vale começar a tocar
};

export type Decisao = { acao: "nada" | "tocar" | "avisar"; motivo: string };

export function decidir(p: { agora: Date; agoraMin: number; alvoMin: number; chamada: Chamada | null; atendeuHoje: boolean }): Decisao {
  const { agora, agoraMin, alvoMin, chamada, atendeuHoje } = p;
  if (atendeuHoje || chamada?.atendida) return { acao: "nada", motivo: "já conversou hoje" };
  if (agoraMin < alvoMin) return { acao: "nada", motivo: "ainda não é a hora" };
  const t = chamada?.tentativas ?? 0;
  const desde = chamada?.ultima_em ? (agora.getTime() - Date.parse(chamada.ultima_em)) / 60000 : Infinity;
  if (t >= AGENDA.maxTentativas) {
    if (!chamada?.aviso_enviado && desde >= AGENDA.intervaloMin) return { acao: "avisar", motivo: "não atendeu" };
    return { acao: "nada", motivo: "tentativas esgotadas" };
  }
  if (desde < AGENDA.intervaloMin) return { acao: "nada", motivo: "aguardando a próxima tentativa" };
  if (t === 0 && agoraMin > alvoMin + AGENDA.janelaMin) return { acao: "nada", motivo: "fora da janela de hoje" };
  return { acao: "tocar", motivo: t === 0 ? "primeira tentativa" : `tentativa ${t + 1}` };
}

export const minutos = (hhmm: string) => {
  const [h, m] = (hhmm || "09:00").split(":").map(Number);
  return (h % 24) * 60 + (m || 0);
};

/** Endereços aceitos para notificações (evita que o servidor seja usado para chamar sites arbitrários). */
const HOSTS_PUSH = [/\.googleapis\.com$/, /\.push\.apple\.com$/, /\.mozilla\.com$/, /\.mozaws\.net$/, /\.notify\.windows\.com$/, /^wns2-.*\.notify\.windows\.com$/];
export function endpointPermitido(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.port && HOSTS_PUSH.some((r) => r.test(u.hostname));
  } catch {
    return false;
  }
}

/** Remédios cuja hora chegou (até 60 min atrás) e que ainda não foram lembrados nem confirmados hoje. */
export function remediosParaLembrar<R extends { nome: string; horario: string }>(remedios: R[], tomadas: { nome: string; horario: string }[], agoraMin: number, janelaMin = 60): R[] {
  return remedios.filter((r) => {
    const m = minutos(r.horario);
    if (agoraMin < m || agoraMin - m > janelaMin) return false;
    return !tomadas.some((t) => t.nome === r.nome && t.horario === r.horario);
  });
}
