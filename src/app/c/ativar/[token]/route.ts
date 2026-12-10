import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_APARELHO } from "@/lib/auth/aparelho";
import { admin, ipCliente } from "@/lib/auth/session";
import { limitar } from "@/lib/security/ratelimit";
import { sha256Hex, tokenValido } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

/** Link que a família manda para o celular do idoso. Guarda o acesso neste aparelho e abre a tela da Clara. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const base = req.nextUrl.origin;
  if (!limitar("ativar:" + (await ipCliente()), 30, 60 * 60 * 1000).ok) return NextResponse.redirect(new URL("/c?erro=tentativas", base));
  const a = tokenValido(token) ? await admin.aparelhoPorToken(sha256Hex(token)) : null;
  if (!a) {
    const r = NextResponse.redirect(new URL("/c?erro=link", base));
    r.cookies.delete(COOKIE_APARELHO);
    return r;
  }
  await admin.atualizarAparelho(a.id, { visto_em: new Date().toISOString() });
  await admin.registrarAcesso("celular_idoso", a.owner_id, await ipCliente());
  const r = NextResponse.redirect(new URL("/c", base));
  r.cookies.set(COOKIE_APARELHO, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 400,
  });
  r.headers.set("Referrer-Policy", "no-referrer");
  return r;
}
