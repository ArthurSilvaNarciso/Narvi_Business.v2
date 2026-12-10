import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_FAMILIAR } from "@/lib/auth/familiar";
import { admin, ipCliente } from "@/lib/auth/session";
import { limitar } from "@/lib/security/ratelimit";
import { sha256Hex, tokenValido } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

/** Link que a família manda para irmãos e netos acompanharem os resumos. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const base = req.nextUrl.origin;
  if (!limitar("ativar-f:" + (await ipCliente()), 30, 60 * 60 * 1000).ok) return NextResponse.redirect(new URL("/f?erro=tentativas", base));
  const f = tokenValido(token) ? await admin.familiarPorToken(sha256Hex(token)) : null;
  if (!f) {
    const r = NextResponse.redirect(new URL("/f?erro=link", base));
    r.cookies.delete(COOKIE_FAMILIAR);
    return r;
  }
  await admin.atualizarFamiliar(f.id, { visto_em: new Date().toISOString() });
  await admin.registrarAcesso("familiar", f.owner_id, await ipCliente());
  const r = NextResponse.redirect(new URL("/f", base));
  r.cookies.set(COOKIE_FAMILIAR, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 400 });
  r.headers.set("Referrer-Policy", "no-referrer");
  return r;
}
