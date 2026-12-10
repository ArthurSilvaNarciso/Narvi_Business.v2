import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPA_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

function seguranca(res: NextResponse) {
  const supa = SUPA_URL ? ` ${new URL(SUPA_URL).origin}` : "";
  res.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      `connect-src 'self'${supa}`,
      "media-src 'self' blob:",
      "worker-src 'self'",
      "manifest-src 'self'",
      "frame-ancestors 'none'",
      "form-action 'self' https://www.mercadopago.com.br",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  );
  res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), geolocation=(), microphone=(self), payment=()");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  return res;
}

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const protegida = req.nextUrl.pathname.startsWith("/app");

  if (SUPA_URL && SUPA_ANON) {
    const sb = createServerClient(SUPA_URL, SUPA_ANON, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          lista.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await sb.auth.getUser();
    if (protegida && !data.user) return seguranca(NextResponse.redirect(new URL("/entrar", req.url)));
  } else if (protegida && !req.cookies.get("td_sessao")) {
    return seguranca(NextResponse.redirect(new URL("/entrar", req.url)));
  }
  if (protegida) res.headers.set("Cache-Control", "private, no-store");
  return seguranca(res);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|sw.js|api/webhooks|api/voz).*)"],
};
