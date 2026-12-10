"use client";

import { useState } from "react";
import { SubmitButton, useAcao } from "@/components/client";
import { FormMessage } from "@/components/ui";
import { enviarAtendimento, type EstadoAjuda } from "./actions";

const TIPOS = [
  { v: "duvida", t: "Dúvida" },
  { v: "problema", t: "Algo não funciona" },
  { v: "lgpd", t: "Meus dados (LGPD)" },
  { v: "cancelamento", t: "Cancelamento" },
] as const;

const campo = "w-full rounded-[14px] border border-sep bg-surface px-4 text-[16px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/15";

export function FaleConosco({ logado, tipoInicial }: { logado: boolean; tipoInicial?: string }) {
  const { estado, onSubmit, pending } = useAcao<EstadoAjuda>(enviarAtendimento);
  const [tipo, setTipo] = useState<string>(TIPOS.some((t) => t.v === tipoInicial) ? tipoInicial! : "duvida");
  if (estado?.protocolo)
    return (
      <div role="status" className="rounded-[22px] bg-brand-soft p-5">
        <p className="font-display text-[24px] font-[760] text-brand-ink-soft">Mensagem recebida</p>
        <p className="mt-1 text-[15px] text-label-2">{estado.ok}</p>
        <p className="mt-3 text-[15px]">Protocolo <b className="num">{estado.protocolo}</b></p>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Assunto" className="flex flex-wrap gap-2">
        {TIPOS.map((t) => (
          <label key={t.v} className={`toque cursor-pointer rounded-full px-4 py-2 text-[14px] font-semibold ${tipo === t.v ? "bg-brand-deep text-white" : "bg-surface"}`}>
            <input type="radio" name="tipo" value={t.v} checked={tipo === t.v} onChange={() => setTipo(t.v)} className="sr-only" />
            {t.t}
          </label>
        ))}
      </div>
      {!logado && (
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-medium text-label-2">Seu e-mail</span>
          <input name="email" type="email" required autoComplete="email" className={campo + " h-12"} />
        </label>
      )}
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-medium text-label-2">Mensagem</span>
        <textarea name="mensagem" required minLength={5} maxLength={2000} rows={4} className={campo + " py-3"} placeholder={tipo === "lgpd" ? "Ex.: quero saber quais dados vocês guardam da minha mãe" : "Conte o que aconteceu"} />
      </label>
      <FormMessage estado={estado} />
      <SubmitButton pending={pending}>Enviar</SubmitButton>
    </form>
  );
}
