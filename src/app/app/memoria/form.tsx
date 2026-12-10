"use client";

import clsx from "clsx";
import { useState } from "react";
import { FormMessage } from "@/components/ui";
import { SubmitButton, useAcao } from "@/components/client";
import { adicionarMemoria, type Estado } from "@/app/app/actions";

const TIPOS = [
  { v: "gosto", t: "Gosta de", ex: "Ex.: novela das seis, fazer bolo" },
  { v: "pessoa", t: "Pessoa querida", ex: "Ex.: Neto Pedrinho, 8 anos" },
  { v: "rotina", t: "Rotina", ex: "Ex.: vai à missa aos domingos" },
  { v: "acompanhar", t: "Acompanhar", ex: "Ex.: ofertas do sacolão do bairro" },
  { v: "saude", t: "Saúde", ex: "Ex.: usa bengala para sair" },
] as const;

export function NovaMemoria({ nome }: { nome: string }) {
  const { estado, onSubmit, pending } = useAcao<Estado>(adicionarMemoria);
  const [tipo, setTipo] = useState<(typeof TIPOS)[number]["v"]>("gosto");
  const atual = TIPOS.find((t) => t.v === tipo)!;
  return (
    <form onSubmit={onSubmit} className="mx-4 flex flex-col gap-3 rounded-[22px] bg-surface p-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-[15px] font-semibold">Contar algo para a Clara sobre {nome}</legend>
        {TIPOS.map((t) => (
          <label key={t.v} className={clsx("toque cursor-pointer rounded-full px-3.5 py-2 text-[14px] font-semibold", tipo === t.v ? "bg-brand-deep text-white" : "bg-surface-2 text-label-2")}>
            <input type="radio" name="tipo" value={t.v} checked={tipo === t.v} onChange={() => setTipo(t.v)} className="sr-only" />
            {t.t}
          </label>
        ))}
      </fieldset>
      <label className="block">
        <span className="sr-only">O que a Clara deve saber</span>
        <input name="texto" required maxLength={200} placeholder={atual.ex} className="h-12 w-full rounded-[14px] bg-surface-2 px-4 text-[16px] outline-none placeholder:text-label-3 focus:ring-2 focus:ring-brand" />
      </label>
      {tipo === "acompanhar" && (
        <label className="block">
          <span className="mb-1 block text-[14px] text-label-2">O que pesquisar (opcional)</span>
          <input name="busca" maxLength={200} placeholder="Ex.: promoções do Sacolão Bom Preço em Volta Redonda" className="h-12 w-full rounded-[14px] bg-surface-2 px-4 text-[16px] outline-none placeholder:text-label-3 focus:ring-2 focus:ring-brand" />
        </label>
      )}
      <FormMessage estado={estado} />
      <SubmitButton pending={pending}>Anotar</SubmitButton>
    </form>
  );
}
