"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { admin, COOKIE_DEMO, exigirSessao, ipHash } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { env, isDemo } from "@/lib/env";
import { tocarFamilia, toqueDaClara } from "@/lib/push/enviar";
import { limitar } from "@/lib/security/ratelimit";
import { novoToken, sha256Hex } from "@/lib/security/crypto";
import { criarAssinatura } from "@/lib/integrations/mercadopago";
import { VERSAO_DADOS_SAUDE } from "@/lib/lgpd";
import { supabaseUsuario } from "@/lib/supabase/server";
import { contatosSchema, idosoSchema, planoSchema, remediosSchema } from "@/lib/validation";

export type Estado = { erro?: string; ok?: string } | undefined;
const msg = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Dados inválidos.";

export async function salvarIdoso(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  const p = idosoSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: msg(p.error) };
  const atual = await s.store.idoso();
  const primeira = !atual;
  if (primeira && fd.get("consentimento") !== "on")
    return { erro: "Confirme que a pessoa sabe do serviço e concorda em receber as ligações." };
  await s.store.salvarIdoso({
    ...p.data,
    consentimento_idoso: atual?.consentimento_idoso || fd.get("consentimento") === "on",
    consentimento_em: atual?.consentimento_em ?? new Date().toISOString(),
  });
  if (primeira) {
    const ip = await ipHash();
    await s.store.registrarConsentimento({ tipo: "consentimento_idoso", versao: VERSAO_DADOS_SAUDE, aceito: true }, ip);
    await s.store.registrarConsentimento({ tipo: "dados_saude", versao: VERSAO_DADOS_SAUDE, aceito: true }, ip);
  }
  await s.store.auditar(primeira ? "idoso_criado" : "idoso_alterado");
  revalidatePath("/app", "layout");
  if (fd.get("proximo")) redirect(String(fd.get("proximo")).startsWith("/app") ? String(fd.get("proximo")) : "/app");
  return { ok: "Salvo." };
}

export async function salvarRemedios(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  const nomes = fd.getAll("nome").map(String);
  const horas = fd.getAll("horario").map(String);
  const lista = nomes.map((nome, i) => ({ nome, horario: horas[i] ?? "" })).filter((r) => r.nome.trim());
  const p = remediosSchema.safeParse(lista);
  if (!p.success) return { erro: msg(p.error) };
  await s.store.salvarRemedios(p.data);
  await s.store.auditar("remedios_alterados", { total: p.data.length });
  revalidatePath("/app", "layout");
  if (fd.get("proximo")) redirect("/app/boas-vindas?passo=3");
  return { ok: "Remédios salvos." };
}

export async function salvarContatos(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  const nomes = fd.getAll("nome").map(String);
  const lista = nomes
    .map((nome, i) => ({
      nome,
      parentesco: String(fd.getAll("parentesco")[i] ?? ""),
      whatsapp: String(fd.getAll("whatsapp")[i] ?? ""),
      recebe_whatsapp: fd.getAll("recebe").map(String).includes(String(i)),
    }))
    .filter((c) => c.nome.trim() || c.whatsapp.trim());
  const p = contatosSchema.safeParse(lista);
  if (!p.success) return { erro: msg(p.error) };
  await s.store.salvarContatos(p.data.map((c, i) => ({ ...c, ordem: i + 1 })));
  await s.store.auditar("contatos_alterados", { total: p.data.length });
  revalidatePath("/app", "layout");
  if (fd.get("proximo")) redirect("/app?bem-vindo=1");
  return { ok: "Contatos salvos." };
}

export async function definirWhatsApp(aceito: boolean) {
  const s = await exigirSessao();
  await s.store.registrarConsentimento({ tipo: "whatsapp", versao: VERSAO_DADOS_SAUDE, aceito }, await ipHash());
  await s.store.auditar(aceito ? "whatsapp_autorizado" : "whatsapp_revogado");
  revalidatePath("/app/ajustes/privacidade");
}

export async function assinar(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  const p = planoSchema.safeParse(fd.get("plano"));
  if (!p.success) return { erro: "Escolha um plano." };
  const r = await criarAssinatura(s.usuario.id, s.usuario.email, p.data).catch((e: Error) => ({ erroMP: e.message }));
  if ("erroMP" in r) return { erro: "Não foi possível abrir o pagamento agora. Tente de novo em instantes." };
  await s.store.auditar("checkout_iniciado", { plano: p.data, simulado: r.simulado });
  if (r.simulado) {
    await admin.definirAssinatura(s.usuario.id, { plano: p.data, status: "teste" });
    revalidatePath("/app", "layout");
    return { ok: "Modo de teste: o pagamento real abre quando o Mercado Pago estiver configurado. Plano alterado." };
  }
  await admin.definirAssinatura(s.usuario.id, { plano: p.data, status: "pendente", mp_preapproval_id: r.id });
  redirect(r.url);
}

export async function excluirConta(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  if (z.literal("EXCLUIR").safeParse(String(fd.get("confirma") ?? "").trim().toUpperCase()).success === false)
    return { erro: 'Digite EXCLUIR para confirmar.' };
  await admin.excluirUsuario(s.usuario.id);
  if (isDemo) (await cookies()).delete(COOKIE_DEMO);
  else await (await supabaseUsuario()).auth.signOut().catch(() => {});
  redirect("/?conta=excluida");
}

// ── Celular do idoso (ligação grátis pelo app) ─────────────────────────────
export type EstadoAparelho = { erro?: string; ok?: string; link?: string } | undefined;

export async function criarAparelho(_: EstadoAparelho, fd: FormData): Promise<EstadoAparelho> {
  const s = await exigirSessao();
  const nome = z.string().trim().min(1, "Dê um nome ao celular.").max(40).safeParse(String(fd.get("nome") ?? "").replace(/[\u0000-\u001f]/g, ""));
  if (!nome.success) return { erro: msg(nome.error) };
  if (!limitar("aparelho:" + s.usuario.id, 10, 60 * 60 * 1000).ok) return { erro: "Muitos links criados. Tente mais tarde." };
  if ((await s.store.aparelhos()).length >= 5) return { erro: "Limite de 5 celulares. Remova um antes de criar outro." };
  const token = novoToken();
  await s.store.criarAparelho(nome.data, sha256Hex(token));
  await s.store.auditar("aparelho_criado");
  revalidatePath("/app", "layout");
  return { ok: "Link criado.", link: `${env.appUrl}/c/ativar/${token}` };
}

export async function removerAparelho(id: string) {
  const s = await exigirSessao();
  if (!z.string().uuid().safeParse(id).success) return;
  await s.store.removerAparelho(id);
  await s.store.auditar("aparelho_removido");
  revalidatePath("/app", "layout");
}

export async function tocarAgora(): Promise<EstadoAparelho> {
  const s = await exigirSessao();
  if (!limitar("tocar:" + s.usuario.id, 5, 60 * 60 * 1000).ok) return { erro: "Você já testou várias vezes. Tente mais tarde." };
  const [idoso, aparelhos] = await Promise.all([s.store.idoso(), s.store.aparelhos()]);
  if (!idoso) return { erro: "Cadastre a pessoa primeiro." };
  if (!aparelhos.some((a) => a.push)) return { erro: "Nenhum celular com as ligações ativadas ainda." };
  const n = await tocarFamilia(aparelhos, toqueDaClara(nomeCurto(idoso)));
  await s.store.auditar("aparelho_teste", { recebidos: n });
  return n ? { ok: `Tocou em ${n} celular${n > 1 ? "es" : ""}.` } : { erro: "Não conseguimos tocar. Abra o link de novo no celular e ative as ligações." };
}
