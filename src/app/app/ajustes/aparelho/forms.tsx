"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { FormMessage } from "@/components/ui";
import { SubmitButton, useAcao } from "@/components/client";
import { criarAparelho, tocarAgora, type EstadoAparelho } from "@/app/app/actions";

export function NovoAparelho({ sugestao }: { sugestao: string }) {
  const { estado, onSubmit, pending } = useAcao<EstadoAparelho>(criarAparelho);
  const [copiado, setCopiado] = useState(false);
  const link = estado?.link;

  async function copiar() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      (document.getElementById("link-aparelho") as HTMLInputElement | null)?.select();
    }
  }

  if (link)
    return (
      <div className="mx-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow)]">
        <p className="text-[15px] font-semibold">Link pronto. Mande para o celular da pessoa.</p>
        <p className="mt-1 text-[13px] text-label-2">Por segurança, ele aparece só agora. Se perder, crie outro.</p>
        <input id="link-aparelho" readOnly value={link} aria-label="Link de ativação" onFocus={(e) => e.currentTarget.select()} className="mt-3 h-11 w-full rounded-[12px] bg-surface-2 px-3 text-[14px] text-label outline-none" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={copiar} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-surface-2 text-[15px] font-semibold">
            {copiado ? <Check className="size-4" /> : <Copy className="size-4" />} {copiado ? "Copiado" : "Copiar"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Oi! Abra este link no seu celular e toque em "Ativar as ligações". É por ele que a Clara vai ligar para conversar com você todo dia: ${link}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-brand-ink"
          >
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        </div>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="mx-4 flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow)]">
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-label-2">Nome do celular</span>
        <input name="nome" defaultValue={sugestao} maxLength={40} required className="h-11 rounded-[12px] bg-surface-2 px-3 text-[16px] outline-none focus:ring-2 focus:ring-brand" />
      </label>
      <FormMessage estado={estado} />
      <SubmitButton pending={pending}>Criar link de ativação</SubmitButton>
    </form>
  );
}

export function TocarAgora() {
  const { estado, onSubmit, pending } = useAcao<EstadoAparelho>(async () => tocarAgora());
  return (
    <form onSubmit={onSubmit} className="mx-4 flex flex-col gap-3">
      <SubmitButton variant="secondary" pending={pending}>Fazer o celular tocar agora</SubmitButton>
      <FormMessage estado={estado} />
    </form>
  );
}
