"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Antes de tudo, a própria pessoa diz se quer conversar com a Clara. */
export function AceiteIdoso({ familia }: { familia: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"pergunta" | "enviando" | "recusou">("pergunta");
  const [erro, setErro] = useState("");

  async function responder(aceito: boolean) {
    setEstado("enviando");
    setErro("");
    try {
      const r = await fetch("/api/aparelho/aceite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ aceito }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? "Não deu certo. Tente de novo.");
      if (aceito) router.refresh();
      else setEstado("recusou");
    } catch (e) {
      setErro((e as Error).message);
      setEstado("pergunta");
    }
  }

  if (estado === "recusou")
    return (
      <div className="mt-8 rounded-[24px] bg-surface p-5">
        <p className="font-display text-[24px] leading-tight font-[760]">Tudo bem.</p>
        <p className="mt-2 text-[19px] leading-snug text-label-2">A Clara não vai ligar. Se mudar de ideia, é só abrir este link de novo.</p>
      </div>
    );

  return (
    <section className="mt-8 rounded-[24px] bg-surface p-5" aria-labelledby="aceite-titulo">
      <h2 id="aceite-titulo" className="font-display text-[26px] leading-tight font-[760]">Antes de começar</h2>
      <ul className="mt-3 flex flex-col gap-2.5 text-[19px] leading-snug">
        <li>• Eu sou uma <b>assistente virtual</b>, não uma pessoa.</li>
        <li>• Vou ligar todo dia para conversar e lembrar dos remédios.</li>
        <li>• Conto para <b>{familia}</b> como você está.</li>
        <li>• Você pode parar quando quiser.</li>
      </ul>
      {erro && <p role="alert" className="mt-3 text-[17px] text-danger">{erro}</p>}
      <div className="mt-5 grid gap-3">
        <button onClick={() => responder(true)} disabled={estado === "enviando"} className="toque h-[62px] rounded-full bg-brand text-[20px] font-semibold text-brand-ink disabled:opacity-60">
          {estado === "enviando" ? "Um instante…" : "Concordo"}
        </button>
        <button onClick={() => responder(false)} disabled={estado === "enviando"} className="toque h-[56px] rounded-full bg-surface-2 text-[18px] font-semibold">
          Agora não
        </button>
      </div>
    </section>
  );
}
