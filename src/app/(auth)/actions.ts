"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { env, isDemo } from "@/lib/env";
import { admin, COOKIE_DEMO, gravarSessaoDemo, ipCliente, ipHash, sessao } from "@/lib/auth/session";
import { VERSAO_PRIVACIDADE, VERSAO_TERMOS } from "@/lib/lgpd";
import { confereSenha, hashSenha } from "@/lib/security/crypto";
import { limitar } from "@/lib/security/ratelimit";
import { demoDb } from "@/lib/store/demo";
import { supabaseUsuario } from "@/lib/supabase/server";
import { cadastroSchema, email as emailSchema, loginSchema } from "@/lib/validation";

export type Estado = { erro?: string; campos?: Record<string, string>; ok?: string } | undefined;

const primeiroErro = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Dados inválidos.";
const devolver = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "").slice(0, 120)]));

export async function cadastrar(_: Estado, fd: FormData): Promise<Estado> {
  const campos = devolver(fd, ["nome", "email", "whatsapp"]);
  const lim = limitar("cadastro:" + (await ipCliente()), Number(process.env.LIMITE_CADASTROS_HORA ?? 5), 60 * 60 * 1000);
  if (!lim.ok) return { erro: "Muitas tentativas. Tente de novo mais tarde.", campos };
  const p = cadastroSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: primeiroErro(p.error), campos };
  const { nome, email, whatsapp, senha } = p.data;

  if (isDemo) {
    if (demoDb.usuarioPorEmail(email)) return { erro: "Este e-mail já tem conta. Entre ou recupere a senha.", campos };
    const { salt, hash } = hashSenha(senha);
    const id = demoDb.criarUsuario({ email, salt, hash }, { nome, whatsapp });
    await gravarSessaoDemo(id);
  } else {
    const sb = await supabaseUsuario();
    const { data, error } = await sb.auth.signUp({
      email, password: senha,
      options: { data: { nome, whatsapp }, emailRedirectTo: `${env.appUrl}/auth/confirmar?proximo=/app/boas-vindas` },
    });
    if (error) return { erro: error.message.includes("registered") ? "Este e-mail já tem conta." : "Não foi possível criar a conta agora.", campos };
    if (!data.session) return { ok: "Enviamos um link de confirmação para o seu e-mail. Abra-o para continuar." };
  }
  const s = await sessao();
  if (s) {
    const ip = await ipHash();
    await s.store.registrarConsentimento({ tipo: "termos", versao: VERSAO_TERMOS, aceito: true }, ip);
    await s.store.registrarConsentimento({ tipo: "privacidade", versao: VERSAO_PRIVACIDADE, aceito: true }, ip);
    await s.store.auditar("conta_criada");
    await admin.registrarAcesso("cadastro", s.usuario.id, await ipCliente());
  }
  redirect("/app/boas-vindas");
}

export async function entrar(_: Estado, fd: FormData): Promise<Estado> {
  const campos = devolver(fd, ["email"]);
  const ip = await ipCliente();
  const p = loginSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { erro: primeiroErro(p.error), campos };
  const lim = limitar("login:" + ip + ":" + p.data.email, 6, 15 * 60 * 1000);
  if (!lim.ok) return { erro: "Muitas tentativas. Aguarde 15 minutos e tente de novo.", campos };
  const generico = "E-mail ou senha incorretos.";

  if (isDemo) {
    const u = demoDb.usuarioPorEmail(p.data.email);
    if (!u || !confereSenha(p.data.senha, u.salt, u.hash)) return { erro: generico, campos };
    await gravarSessaoDemo(u.id);
  } else {
    const sb = await supabaseUsuario();
    const { error } = await sb.auth.signInWithPassword({ email: p.data.email, password: p.data.senha });
    if (error) return { erro: error.message.includes("confirm") ? "Confirme seu e-mail antes de entrar." : generico, campos };
  }
  const s = await sessao();
  await s?.store.auditar("login");
  // Marco Civil da Internet, art. 15: registro de acesso guardado por 6 meses
  await admin.registrarAcesso("login", s?.usuario.id ?? null, ip);
  redirect("/app");
}

export async function sair() {
  const s = await sessao();
  await s?.store.auditar("logout");
  if (isDemo) (await cookies()).delete(COOKIE_DEMO);
  else await (await supabaseUsuario()).auth.signOut();
  redirect("/entrar");
}

export async function recuperar(_: Estado, fd: FormData): Promise<Estado> {
  const p = emailSchema.safeParse(fd.get("email"));
  if (!p.success) return { erro: "Informe um e-mail válido." };
  const lim = limitar("recuperar:" + (await ipCliente()), 3, 60 * 60 * 1000);
  if (!lim.ok) return { erro: "Muitas tentativas. Tente de novo mais tarde." };
  if (!isDemo) {
    const sb = await supabaseUsuario();
    await sb.auth.resetPasswordForEmail(p.data, { redirectTo: `${env.appUrl}/auth/confirmar?proximo=/app/ajustes/senha` });
  }
  // Mesma resposta exista ou não a conta (evita descobrir e-mails cadastrados).
  return { ok: "Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha." + (isDemo ? " (Modo demonstração: nenhum e-mail é enviado.)" : "") };
}

export async function trocarSenha(_: Estado, fd: FormData): Promise<Estado> {
  const s = await sessao();
  if (!s) redirect("/entrar");
  const { senha: senhaSchema } = await import("@/lib/validation");
  const p = senhaSchema.safeParse(fd.get("senha"));
  if (!p.success) return { erro: primeiroErro(p.error) };
  if (fd.get("senha") !== fd.get("confirma")) return { erro: "As senhas não são iguais." };
  if (isDemo) {
    const { salt, hash } = hashSenha(p.data);
    demoDb.trocarSenha(s.usuario.id, salt, hash);
  } else {
    const { error } = await (await supabaseUsuario()).auth.updateUser({ password: p.data });
    if (error) return { erro: "Não foi possível trocar a senha agora." };
  }
  await s.store.auditar("senha_trocada");
  return { ok: "Senha alterada." };
}
