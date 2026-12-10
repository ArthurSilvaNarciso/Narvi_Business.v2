"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { SubmitButton, useAcao } from "@/components/client";
import { FormMessage } from "@/components/ui";
import { criarFamiliarLink, type EstadoAparelho } from "@/app/app/actions";

export function ConvidarFamiliar({ pessoa }: { pessoa: string }) {
  const { estado, onSubmit, pending } = useAcao<EstadoAparelho>(criarFamiliarLink);
  const [copiado, setCopiado] = useState(false);
  const link = estado?.link;
  if (link)
    return (
      <div className="mx-4 rounded-[22px] bg-surface p-5">
        <p className="font-display text-[22px] font-[720]">Link pronto</p>
        <p className="mt-1 text-[14px] text-label-2">Aparece só agora. Se perder, crie outro.</p>
        <input readOnly value={link} aria-label="Link do familiar" onFocus={(e) => e.currentTarget.select()} className="mt-3 h-11 w-full rounded-[12px] bg-surface-2 px-3 text-[14px] outline-none" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiado(true); } catch {} }} className="toque inline-flex h-11 items-center justify-center gap-2 rounded-full bg-surface-2 text-[15px] font-semibold">
            {copiado ? <Check className="size-4" /> : <Copy className="size-4" />} {copiado ? "Copiado" : "Copiar"}
          </button>
          <a href={`https://wa.me/?text=${encodeURIComponent(`Acompanhe como ${pessoa} está pelo Tododia. Abra este link e toque em "Receber alertas": ${link}`)}`} target="_blank" rel="noopener noreferrer" className="toque inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-brand-ink">
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        </div>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className="mx-4 flex flex-col gap-3 rounded-[22px] bg-surface p-5">
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-medium text-label-2">Quem vai acompanhar?</span>
        <input name="nome" required maxLength={40} placeholder="Ex.: Ricardo (irmão)" className="h-12 w-full rounded-[14px] bg-surface-2 px-4 text-[16px] outline-none focus:ring-2 focus:ring-brand" />
      </label>
      <FormMessage estado={estado} />
      <SubmitButton pending={pending}>Criar link</SubmitButton>
    </form>
  );
}
