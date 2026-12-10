"use client";

import clsx from "clsx";
import { PhoneCall, Smartphone } from "lucide-react";
import { useState } from "react";
import { FormMessage } from "@/components/ui";
import { SubmitButton, useAcao } from "@/components/client";
import { definirCanal, ligarTesteTelefone, type Estado } from "@/app/app/actions";

export function EscolherCanal({ atual, nome }: { atual: "app" | "telefone"; nome: string }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(definirCanal);
  const [canal, setCanal] = useState(atual);
  const opcoes = [
    { v: "telefone" as const, Icon: PhoneCall, t: "Ligação de telefone", d: `O telefone de ${nome} toca como uma ligação normal. Fixo ou celular, sem app.`, selo: "Recomendado" },
    { v: "app" as const, Icon: Smartphone, t: "Pelo app no celular", d: "Toca no celular pelo app, de graça. Precisa ativar o link uma vez." },
  ];
  return (
    <form onSubmit={onSubmit} className="mx-4 flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2.5">
        <legend className="sr-only">Como a Clara liga</legend>
        {opcoes.map(({ v, Icon, t, d, selo }) => (
          <label key={v} className={clsx("toque flex cursor-pointer items-start gap-3 rounded-[22px] p-4 ring-2 transition-colors", canal === v ? "bg-brand-soft ring-brand" : "bg-surface ring-transparent")}>
            <input type="radio" name="canal" value={v} checked={canal === v} onChange={() => setCanal(v)} className="sr-only" />
            <span className={clsx("grid size-11 shrink-0 place-items-center rounded-full", canal === v ? "bg-brand text-brand-ink" : "bg-surface-2 text-label-2")}><Icon className="size-5" /></span>
            <span className="flex-1">
              <span className="flex flex-wrap items-center gap-2 text-[17px] font-semibold">{t}{selo && <span className="rounded-full bg-sol-soft px-2 py-0.5 text-[12px] font-bold text-sol">{selo}</span>}</span>
              <span className="mt-0.5 block text-[15px] leading-snug text-label-2">{d}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <FormMessage estado={estado} />
      {canal !== atual && <SubmitButton pending={pending}>Salvar</SubmitButton>}
    </form>
  );
}

export function LigarTeste({ nome }: { nome: string }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(async () => ligarTesteTelefone());
  return (
    <form onSubmit={onSubmit} className="mx-4 flex flex-col gap-3">
      <SubmitButton pending={pending} variant="secondary"><PhoneCall className="size-[18px]" /> Ligar para {nome} agora</SubmitButton>
      <FormMessage estado={estado} />
    </form>
  );
}
