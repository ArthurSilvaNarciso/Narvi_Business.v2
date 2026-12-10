/** Datas sempre no fuso de Brasília (o servidor da Vercel roda em UTC). */
export const TZ = "America/Sao_Paulo";

const partes = (d: Date) => {
  const f = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return o;
};

/** "2026-12-10" no fuso de Brasília */
export const diaBR = (d: Date) => {
  const p = partes(d);
  return `${p.year}-${p.month}-${p.day}`;
};
export const horaBR = (d: Date) => {
  const p = partes(d);
  return `${Number(p.hour) % 24}h${p.minute}`;
};
export const fmtHora = (hhmm: string) => (hhmm || "09:00").replace(/^0/, "").replace(":", "h");

export function rotuloDia(d: Date, hoje = new Date()) {
  const a = diaBR(d), h = diaBR(hoje);
  const ontem = diaBR(new Date(hoje.getTime() - 864e5));
  if (a === h) return "Hoje";
  if (a === ontem) return "Ontem";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "short" }).format(d).replace(/^\w/, (c) => c.toUpperCase());
}

export const minutosAgoraBR = (d = new Date()) => {
  const p = partes(d);
  return (Number(p.hour) % 24) * 60 + Number(p.minute);
};

export function saudacao(d = new Date()) {
  const m = minutosAgoraBR(d);
  return m < 12 * 60 ? "Bom dia" : m < 18 * 60 ? "Boa tarde" : "Boa noite";
}

export const diaSemanaCurto = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "narrow" }).format(d).toUpperCase();
export const diaDoMes = (d: Date) => Number(partes(d).day);

/** 0 = domingo ... 6 = sábado, no fuso de Brasília */
export const diaSemanaBR = (d = new Date()) =>
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(d));

export const diaSemanaLongo = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long" }).format(d);
export const mesNome = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, month: "long" }).format(d);
export const anoBR = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, year: "numeric" }).format(d);
