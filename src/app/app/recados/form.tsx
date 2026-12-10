"use client";

import { Send } from "lucide-react";
import { useRef, useState } from "react";
import { useAcao } from "@/components/client";
import { FormMessage } from "@/components/ui";
import type { EstadoRecado } from "@/app/app/actions";

const PRONTOS = ["Bom dia! Te amo.", "Já tomou o remédio?", "Domingo eu passo aí.", "Estou com saudade.", "Liga pra mim depois?"];

/** Escrever um recado curto; sugestões prontas para quem tem pressa. Serve para a família e para os irmãos. */
export function NovoRecado({ pessoa, acao }: { pessoa: string; acao: (e: EstadoRecado, fd: FormData) => Promise<EstadoRecado> }) {
  const { estado, onSubmit, pending } = useAcao<EstadoRecado>(acao);
  const [texto, setTexto] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const enviar = (e: React.FormEvent<HTMLFormElement>) => {
    onSubmit(e);
    setTexto("");
  };
  return (
    <form ref={form} onSubmit={enviar} className="flex flex-col gap-3 rounded-[24px] bg-surface p-4">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {PRONTOS.map((p) => (
          <button key={p} type="button" onClick={() => setTexto(p)} className="toque shrink-0 rounded-full bg-surface-2 px-3.5 py-2 text-[14px] font-medium">
            {p}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="sr-only">Recado para {pessoa}</span>
        <textarea name="texto" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={280} rows={3} required placeholder={`Escreva para ${pessoa}…`} className="w-full resize-none rounded-[16px] bg-surface-2 px-4 py-3 text-[17px] leading-snug outline-none focus:ring-2 focus:ring-brand" />
      </label>
      <div className="flex items-center justify-between gap-3">
        <span className="num text-[13px] text-label-3">{texto.length}/280</span>
        <button disabled={pending || !texto.trim()} className="toque inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 text-[16px] font-semibold text-brand-ink disabled:opacity-50">
          {pending ? "Enviando…" : <><Send className="size-[18px]" /> Enviar recado</>}
        </button>
      </div>
      <FormMessage estado={estado} />
    </form>
  );
}
