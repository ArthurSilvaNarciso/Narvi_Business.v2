"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { admin, COOKIE_DEMO, exigirSessao, ipHash } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { env, isDemo, mode } from "@/lib/env";
import { ligarPara } from "@/lib/voz/ligar";
import { e164 } from "@/lib/voz/twilio";
import { tocarFamilia, toqueDaClara } from "@/lib/push/enviar";
import { enviarRecado } from "@/lib/recados/enviar";
import { limitar } from "@/lib/security/ratelimit";
import { novoToken, sha256Hex } from "@/lib/security/crypto";
import { cancelarAssinaturaMP, criarAssinatura } from "@/lib/integrations/mercadopago";
import { VERSAO_DADOS_SAUDE, VERSAO_PRIVACIDADE, VERSAO_TERMOS } from "@/lib/lgpd";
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
    canal: atual?.canal ?? (mode.telefone && e164(p.data.telefone) ? "telefone" : "app"),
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

// ── Cancelamento e direito de arrependimento (CDC art. 49; Decreto 7.962/2013, art. 5º) ──
export type EstadoCancelamento = { erro?: string; ok?: string; protocolo?: string; arrependimento?: boolean } | undefined;

export async function cancelarAssinatura(_: EstadoCancelamento, fd: FormData): Promise<EstadoCancelamento> {
  const s = await exigirSessao();
  if (fd.get("confirmo") !== "on") return { erro: "Marque a caixa para confirmar o cancelamento." };
  const motivo = String(fd.get("motivo") ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 500);
  const a = await s.store.assinatura();
  if (!a || a.status === "cancelada") return { erro: "Seu plano já está cancelado." };
  // 7 dias contados a partir da contratação paga
  const arrependimento = a.status === "ativa" && Date.now() - Date.parse(a.atualizado_em) <= 7 * 864e5;
  if (a.mp_preapproval_id) {
    try {
      await cancelarAssinaturaMP(a.mp_preapproval_id);
    } catch {
      return { erro: "Não conseguimos falar com o Mercado Pago agora. Tente de novo em instantes ou use a Central de ajuda." };
    }
  }
  await admin.definirAssinatura(s.usuario.id, { status: "cancelada" });
  const at = await admin.criarAtendimento(s.usuario.id, {
    tipo: arrependimento ? "arrependimento" : "cancelamento",
    mensagem: (arrependimento ? "Arrependimento em até 7 dias: devolver o valor integral. " : "Cancelamento pelo app. ") + (motivo ? `Motivo: ${motivo}` : ""),
    email: s.usuario.email,
  });
  await s.store.auditar(arrependimento ? "arrependimento" : "assinatura_cancelada", { protocolo: at.protocolo });
  revalidatePath("/app", "layout");
  return {
    ok: arrependimento
      ? "Assinatura cancelada. Como você está dentro dos 7 dias, devolvemos 100% do valor pago no mesmo meio de pagamento."
      : "Assinatura cancelada. Não haverá novas cobranças. As ligações param no fim do período já pago.",
    protocolo: at.protocolo,
    arrependimento,
  };
}

// ── Novo aceite quando os Termos ou a Política mudam ──
export async function aceitarNovosTermos() {
  const s = await exigirSessao();
  const ip = await ipHash();
  await s.store.registrarConsentimento({ tipo: "termos", versao: VERSAO_TERMOS, aceito: true }, ip);
  await s.store.registrarConsentimento({ tipo: "privacidade", versao: VERSAO_PRIVACIDADE, aceito: true }, ip);
  await s.store.auditar("termos_atualizados_aceitos", { versao: VERSAO_TERMOS });
  revalidatePath("/app", "layout");
}

// ── Família que acompanha pelo link (irmãos, netos) ──
export async function criarFamiliarLink(_: EstadoAparelho, fd: FormData): Promise<EstadoAparelho> {
  const s = await exigirSessao();
  const nome = z.string().trim().min(1, "Diga quem vai acompanhar.").max(40).safeParse(String(fd.get("nome") ?? "").replace(/[\u0000-\u001f]/g, ""));
  if (!nome.success) return { erro: msg(nome.error) };
  if (!limitar("familiar:" + s.usuario.id, 10, 60 * 60 * 1000).ok) return { erro: "Muitos links criados. Tente mais tarde." };
  if ((await s.store.familiares()).length >= 8) return { erro: "Limite de 8 familiares. Remova um antes." };
  const token = novoToken();
  await s.store.criarFamiliar(nome.data, sha256Hex(token));
  await s.store.auditar("familiar_convidado");
  revalidatePath("/app/ajustes/familia");
  return { ok: "Link criado.", link: `${env.appUrl}/f/ativar/${token}` };
}

export async function removerFamiliarLink(id: string) {
  const s = await exigirSessao();
  if (!z.string().uuid().safeParse(id).success) return;
  await s.store.removerFamiliar(id);
  await s.store.auditar("familiar_removido");
  revalidatePath("/app/ajustes/familia");
}

// ── Recados para a pessoa acompanhada ──
export type EstadoRecado = { erro?: string; ok?: string } | undefined;
const textoRecado = z.string().trim().min(1, "Escreva o recado.").max(280, "Até 280 letras.");

export async function mandarRecado(_: EstadoRecado, fd: FormData): Promise<EstadoRecado> {
  const s = await exigirSessao();
  const t = textoRecado.safeParse(String(fd.get("texto") ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, ""));
  if (!t.success) return { erro: msg(t.error) };
  if (!limitar("recado:" + s.usuario.id, 30, 24 * 60 * 60 * 1000).ok) return { erro: "Muitos recados hoje. Tente amanhã." };
  const perfil = await s.store.perfil();
  await enviarRecado(s.store, (perfil?.nome || "Família").split(" ")[0], t.data);
  revalidatePath("/app", "layout");
  return { ok: "Recado enviado." };
}

export async function apagarRecado(id: string) {
  const s = await exigirSessao();
  if (!z.string().uuid().safeParse(id).success) return;
  await s.store.removerRecado(id);
  revalidatePath("/app/recados");
}

// ── Ligação por telefone de verdade ──
export async function definirCanal(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  const canal = fd.get("canal") === "telefone" ? "telefone" : "app";
  const idoso = await s.store.idoso();
  if (!idoso) return { erro: "Cadastre a pessoa primeiro." };
  if (canal === "telefone" && !e164(idoso.telefone)) return { erro: "Cadastre o telefone dela primeiro (fixo ou celular, com DDD)." };
  await s.store.definirCanal(canal);
  await s.store.auditar("canal_alterado", { canal });
  revalidatePath("/app", "layout");
  return { ok: canal === "telefone" ? "Pronto: a Clara vai ligar para o telefone dela." : "Pronto: a Clara vai ligar pelo app no celular dela." };
}

export async function ligarTesteTelefone(): Promise<Estado> {
  const s = await exigirSessao();
  if (!mode.telefone) return { erro: "A ligação por telefone ainda não foi configurada pela equipe." };
  if (!limitar("ligar-teste:" + s.usuario.id, 3, 24 * 60 * 60 * 1000).ok) return { erro: "Você já fez 3 ligações de teste hoje. Tente amanhã." };
  const idoso = await s.store.idoso();
  if (!idoso || !e164(idoso.telefone)) return { erro: "Cadastre o telefone dela primeiro." };
  const r = await ligarPara(s.usuario.id, idoso.telefone, { tipo: "teste" });
  await s.store.auditar("ligacao_teste_telefone", { ok: r.ok });
  return r.ok ? { ok: `Ligando para ${nomeCurto(idoso)} agora. O telefone dela vai tocar em alguns segundos.` } : { erro: "Não conseguimos ligar agora. Confira o número e tente de novo." };
}

// ── O que a Clara sabe sobre a pessoa ──
const memoriaSchema = z.object({
  tipo: z.enum(["gosto", "pessoa", "rotina", "saude", "acompanhar"]),
  texto: z.string().trim().min(2, "Escreva o que a Clara deve saber.").max(200, "Até 200 letras."),
  busca: z.string().trim().max(200).optional(),
});

export async function adicionarMemoria(_: Estado, fd: FormData): Promise<Estado> {
  const s = await exigirSessao();
  const p = memoriaSchema.safeParse({ tipo: fd.get("tipo"), texto: String(fd.get("texto") ?? "").replace(/[\u0000-\u001f]/g, " "), busca: fd.get("busca") || undefined });
  if (!p.success) return { erro: msg(p.error) };
  if (!limitar("memoria:" + s.usuario.id, 40, 24 * 60 * 60 * 1000).ok) return { erro: "Muitas alterações hoje. Tente amanhã." };
  const idoso = await s.store.idoso();
  const busca = p.data.tipo === "acompanhar" ? (p.data.busca || `${p.data.texto}${idoso?.cidade ? ` em ${idoso.cidade}` : ""}`).slice(0, 200) : null;
  await s.store.criarMemoria({ tipo: p.data.tipo, texto: p.data.texto, busca, fonte: "familia" });
  await s.store.auditar("memoria_familia", { tipo: p.data.tipo });
  revalidatePath("/app/memoria");
  return { ok: "A Clara anotou." };
}

export async function apagarMemoria(id: string) {
  const s = await exigirSessao();
  if (!z.string().uuid().safeParse(id).success) return;
  await s.store.removerMemoria(id);
  await s.store.auditar("memoria_apagada");
  revalidatePath("/app/memoria");
}
