"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { admin, sessao } from "@/lib/auth/session";
import { env } from "@/lib/env";

export async function exigirAdmin() {
  const s = await sessao();
  // quem não é da equipe vê "página não encontrada" (não revela que o painel existe)
  if (!s || !env.adminEmails.includes(s.usuario.email.toLowerCase())) notFound();
  return s;
}

export async function responder(id: string, fd: FormData) {
  const s = await exigirAdmin();
  const r = z.string().trim().min(2).max(4000).safeParse(fd.get("resposta"));
  if (!z.string().uuid().safeParse(id).success || !r.success) return;
  await admin.responderAtendimento(id, r.data);
  await s.store.auditar("admin_respondeu", { atendimento: id });
  revalidatePath("/admin");
}
