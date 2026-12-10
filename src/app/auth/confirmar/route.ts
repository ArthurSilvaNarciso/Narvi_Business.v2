import { NextResponse, type NextRequest } from "next/server";
import { isDemo } from "@/lib/env";
import { supabaseUsuario } from "@/lib/supabase/server";
import { ipHash, sessao } from "@/lib/auth/session";
import { VERSAO_PRIVACIDADE, VERSAO_TERMOS } from "@/lib/lgpd";

/**
 * Destino dos links enviados por e-mail pelo Supabase (confirmação de cadastro e nova senha).
 * Troca o código do link por uma sessão e leva a pessoa para dentro do app.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const proximoBruto = url.searchParams.get("proximo") ?? "/app";
  // Só aceita destinos internos do app (evita redirecionamento aberto).
  const proximo = /^\/app(\/[\w\-/]*)?$/.test(proximoBruto) ? proximoBruto : "/app";
  const code = url.searchParams.get("code");
  if (isDemo || !code) return NextResponse.redirect(new URL("/entrar", url.origin));

  const sb = await supabaseUsuario();
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/entrar?erro=link", url.origin));

  // Quem confirmou o e-mail ainda não teve os aceites gravados no cadastro.
  const s = await sessao();
  if (s) {
    const feitos = new Set((await s.store.consentimentos()).map((c) => c.tipo));
    const ip = await ipHash();
    if (!feitos.has("termos")) {
      await s.store.registrarConsentimento({ tipo: "termos", versao: VERSAO_TERMOS, aceito: true }, ip);
      await s.store.registrarConsentimento({ tipo: "privacidade", versao: VERSAO_PRIVACIDADE, aceito: true }, ip);
      await s.store.auditar("conta_criada");
    }
  }
  return NextResponse.redirect(new URL(proximo, url.origin));
}
