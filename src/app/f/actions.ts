"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EstadoRecado } from "@/app/app/actions";
import { familiarAtual } from "@/lib/auth/familiar";
import { enviarRecado } from "@/lib/recados/enviar";
import { limitar } from "@/lib/security/ratelimit";

/** Irmãos e netos também mandam recado (é a única coisa que podem escrever). */
export async function mandarRecadoFamiliar(_: EstadoRecado, fd: FormData): Promise<EstadoRecado> {
  const f = await familiarAtual();
  if (!f) return { erro: "Link inválido." };
  const t = z.string().trim().min(1, "Escreva o recado.").max(280, "Até 280 letras.").safeParse(String(fd.get("texto") ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, ""));
  if (!t.success) return { erro: t.error.issues[0]?.message };
  if (!limitar("recado-f:" + f.familiarId, 15, 24 * 60 * 60 * 1000).ok) return { erro: "Muitos recados hoje. Tente amanhã." };
  await enviarRecado(f.store, f.nome.split(" ")[0], t.data);
  revalidatePath("/f");
  return { ok: "Recado enviado." };
}
