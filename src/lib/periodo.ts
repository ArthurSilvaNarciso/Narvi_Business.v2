/** Cor de apoio por período do dia: manhã = sol, tarde = céu, noite = lilás. Ajuda a pessoa a achar "o remédio da noite" sem ler. */
export type Periodo = "manha" | "tarde" | "noite";

export function periodoDe(horario: string | number): Periodo {
  const h = typeof horario === "number" ? horario : Number(String(horario).split(":")[0]);
  if (h >= 5 && h < 12) return "manha";
  if (h >= 12 && h < 18) return "tarde";
  return "noite";
}

export const PERIODO = {
  manha: { nome: "Manhã", texto: "text-sol", fundo: "bg-sol", suave: "bg-sol-soft", borda: "border-sol" },
  tarde: { nome: "Tarde", texto: "text-ceu", fundo: "bg-ceu", suave: "bg-ceu-soft", borda: "border-ceu" },
  noite: { nome: "Noite", texto: "text-lilas", fundo: "bg-lilas", suave: "bg-lilas-soft", borda: "border-lilas" },
} as const;

export const COR_ICONE = {
  brand: "bg-brand-soft text-brand-ink-soft",
  sol: "bg-sol-soft text-sol",
  ceu: "bg-ceu-soft text-ceu",
  lilas: "bg-lilas-soft text-lilas",
  terra: "bg-terra-soft text-terra",
  danger: "bg-danger-soft text-danger",
  neutro: "bg-surface-2 text-label-2",
} as const;
export type CorIcone = keyof typeof COR_ICONE;
