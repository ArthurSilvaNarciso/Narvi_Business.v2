"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { SubmitButton, useAcao } from "@/components/client";
import { Field, FormMessage } from "@/components/ui";
import { cadastrar, entrar, recuperar, trocarSenha, type Estado } from "./actions";

function Senha({ name, label, autoComplete, hint }: { name: string; label: string; autoComplete: string; hint?: string }) {
  const [ver, setVer] = useState(false);
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-medium text-label-2">{label}</span>
      <span className="relative block">
        <input
          name={name}
          type={ver ? "text" : "password"}
          autoComplete={autoComplete}
          required
          maxLength={72}
          className="h-12 w-full rounded-[14px] border border-sep bg-surface pr-12 pl-4 text-[16px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
        <button type="button" onClick={() => setVer(!ver)} className="absolute top-1 right-1 grid size-10 place-items-center rounded-full text-label-3" aria-label={ver ? "Esconder senha" : "Mostrar senha"}>
          {ver ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </span>
      {hint && <span className="mt-1.5 block text-[13px] text-label-3">{hint}</span>}
    </label>
  );
}

export function EntrarForm() {
  const { estado, onSubmit, pending } = useAcao<Estado>(entrar);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormMessage estado={estado} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={estado?.campos?.email} />
      <Senha name="senha" label="Senha" autoComplete="current-password" />
      <Link href="/recuperar" className="-mt-1 self-end text-[14px] font-medium text-brand">
        Esqueci a senha
      </Link>
      <SubmitButton pending={pending}>Entrar</SubmitButton>
    </form>
  );
}

export function CadastroForm() {
  const { estado, onSubmit, pending } = useAcao<Estado>(cadastrar);
  if (estado?.ok)
    return (
      <div className="flex flex-col gap-4">
        <FormMessage estado={estado} />
        <Link href="/entrar" className="text-center font-medium text-brand">
          Voltar para entrar
        </Link>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormMessage estado={estado} />
      <Field label="Seu nome" name="nome" autoComplete="name" required maxLength={60} defaultValue={estado?.campos?.nome} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={estado?.campos?.email} />
      <Field label="Seu WhatsApp" name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" placeholder="(24) 99999-9999" required defaultValue={estado?.campos?.whatsapp} hint="Os resumos das ligações chegam aqui." />
      <Senha name="senha" label="Crie uma senha" autoComplete="new-password" hint="Pelo menos 8 caracteres, com letras e números." />
      <label className="flex items-start gap-3 text-[14px] text-label-2">
        <input type="checkbox" name="termos" required className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" />
        <span>
          Li e aceito os <Link href="/termos" className="font-medium text-brand" target="_blank">Termos de Uso</Link> e a{" "}
          <Link href="/privacidade" className="font-medium text-brand" target="_blank">Política de Privacidade</Link>.
        </span>
      </label>
      <SubmitButton pending={pending}>Criar conta grátis</SubmitButton>
    </form>
  );
}

export function RecuperarForm() {
  const { estado, onSubmit, pending } = useAcao<Estado>(recuperar);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormMessage estado={estado} />
      <Field label="E-mail da conta" name="email" type="email" autoComplete="email" inputMode="email" required />
      <SubmitButton pending={pending}>Enviar link</SubmitButton>
    </form>
  );
}

export function TrocarSenhaForm() {
  const { estado, onSubmit, pending } = useAcao<Estado>(trocarSenha);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormMessage estado={estado} />
      <Senha name="senha" label="Nova senha" autoComplete="new-password" hint="Pelo menos 8 caracteres, com letras e números." />
      <Senha name="confirma" label="Repita a nova senha" autoComplete="new-password" />
      <SubmitButton pending={pending}>Salvar nova senha</SubmitButton>
    </form>
  );
}
