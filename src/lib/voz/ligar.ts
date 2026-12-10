import "server-only";
import { admin } from "@/lib/auth/session";
import type { LigacaoVoz } from "@/lib/types";
import { discar } from "./twilio";

/** Cria o registro da ligação e pede para a operadora discar. */
export async function ligarPara(ownerId: string, telefone: string, v: Partial<Omit<LigacaoVoz, "id" | "owner_id">> & { tipo: LigacaoVoz["tipo"] }) {
  const voz = await admin.criarVoz(ownerId, { ...v, status: "discando" });
  const d = await discar(telefone, voz.id);
  if (!d.ok) {
    await admin.atualizarVoz(voz.id, { status: "falhou" });
    console.error("[voz discar]", d.erro);
    return { ok: false as const, erro: d.erro, voz };
  }
  await admin.atualizarVoz(voz.id, { call_sid: d.sid, status: d.simulado ? "simulada" : "discando" });
  return { ok: true as const, voz: { ...voz, call_sid: d.sid, status: d.simulado ? ("simulada" as const) : ("discando" as const) } };
}
