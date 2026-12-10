import { cookies } from "next/headers";
import { COOKIE_APARELHO } from "@/lib/auth/aparelho";
import { tokenValido } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

/**
 * Manifesto do app "Clara" instalado no celular do idoso.
 * No iPhone o app da tela inicial não enxerga os cookies do Safari,
 * então o endereço inicial já leva o link de ativação deste celular.
 */
export async function GET() {
  const token = (await cookies()).get(COOKIE_APARELHO)?.value ?? "";
  const inicio = tokenValido(token) ? `/c/ativar/${token}` : "/c";
  return new Response(
    JSON.stringify({
      name: "Clara · Tododia",
      short_name: "Clara",
      description: "A Clara liga todo dia para conversar com você.",
      start_url: inicio,
      scope: "/c",
      display: "standalone",
      orientation: "portrait",
      background_color: "#0b0d0c",
      theme_color: "#0a7f55",
      lang: "pt-BR",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    }),
    { headers: { "content-type": "application/manifest+json", "cache-control": "private, no-store" } },
  );
}
