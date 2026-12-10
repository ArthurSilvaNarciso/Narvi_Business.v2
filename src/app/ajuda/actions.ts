"use server";

import { z } from "zod";
import { admin, ipCliente, sessao } from "@/lib/auth/session";
import { limitar } from "@/lib/security/ratelimit";

export type EstadoAjuda = { erro?: string; ok?: string; protocolo?: string } | undefined;

const schema = z.object({
  tipo: z.enum(["duvida", "problema", "lgpd", "cancelamento"]),
  mensagem: z.string().trim().min(5, "Escreva um pouco mais.").max(2000),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("E-mail inválido.").max(254)]).optional(),
});

/** Fale com a gente: gera protocolo na hora (Decreto 7.962/2013, art. 4º, IV e V). */
export async function enviarAtendimento(_: EstadoAjuda, fd: FormData): Promise<EstadoAjuda> {
  if (!limitar("ajuda:" + (await ipCliente()), 5, 60 * 60 * 1000).ok) return { erro: "Você já mandou várias mensagens. Aguarde um pouco." };
  const p = schema.safeParse({ tipo: fd.get("tipo"), mensagem: String(fd.get("mensagem") ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, ""), email: fd.get("email") ?? "" });
  if (!p.success) return { erro: p.error.issues[0]?.message ?? "Dados inválidos." };
  const s = await sessao();
  const email = s?.usuario.email ?? p.data.email ?? "";
  if (!email) return { erro: "Informe seu e-mail para podermos responder." };
  const a = await admin.criarAtendimento(s?.usuario.id ?? null, { tipo: p.data.tipo, mensagem: p.data.mensagem, email });
  await s?.store.auditar("atendimento_aberto", { protocolo: a.protocolo, tipo: a.tipo });
  return { ok: "Recebemos sua mensagem. Respondemos em até 5 dias úteis, normalmente no mesmo dia.", protocolo: a.protocolo };
}
