import "server-only";
import { NextResponse } from "next/server";

export const json = (dados: unknown, status = 200) =>
  NextResponse.json(dados, { status, headers: { "cache-control": "no-store" } });

export const erro = (mensagem: string, status: number) => json({ erro: mensagem }, status);

/** Lê JSON do corpo com limite de tamanho (protege contra corpos gigantes). */
export async function lerJson(req: Request, maxBytes = 32_000): Promise<unknown> {
  const tipo = req.headers.get("content-type") ?? "";
  if (!tipo.includes("application/json")) throw new ErroHttp("Envie JSON.", 415);
  const tam = Number(req.headers.get("content-length") ?? 0);
  if (tam > maxBytes) throw new ErroHttp("Conteúdo grande demais.", 413);
  const txt = await req.text();
  if (txt.length > maxBytes) throw new ErroHttp("Conteúdo grande demais.", 413);
  try {
    return JSON.parse(txt);
  } catch {
    throw new ErroHttp("JSON inválido.", 400);
  }
}

export class ErroHttp extends Error {
  constructor(msg: string, public status: number) {
    super(msg);
  }
}

/** Confere se a requisição veio do próprio site (proteção extra contra CSRF nas rotas de API). */
export function mesmaOrigem(req: Request) {
  const origem = req.headers.get("origin");
  if (!origem) return true; // navegadores sempre mandam Origin em POST com fetch; ferramentas internas não
  try {
    return new URL(origem).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}
