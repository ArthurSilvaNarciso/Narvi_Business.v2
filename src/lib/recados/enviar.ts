import "server-only";
import { nomeCurto } from "@/lib/clara/engine";
import { tocarFamilia } from "@/lib/push/enviar";
import type { Store } from "@/lib/store/types";

/** Grava o recado e avisa o celular da pessoa ("Recado de Marta"). */
export async function enviarRecado(store: Store, autor: string, texto: string) {
  const r = await store.criarRecado(autor, texto);
  const [idoso, aparelhos] = await Promise.all([store.idoso(), store.aparelhos()]);
  const prontos = aparelhos.filter((a) => a.push && a.aceite_em);
  const entregues = prontos.length
    ? await tocarFamilia(prontos, { titulo: `Recado de ${autor}`, corpo: texto.slice(0, 120), url: "/c", tag: "recado", insistente: false })
    : 0;
  await store.auditar("recado_enviado", { autor, para: idoso ? nomeCurto(idoso) : "", notificados: entregues });
  return r;
}
