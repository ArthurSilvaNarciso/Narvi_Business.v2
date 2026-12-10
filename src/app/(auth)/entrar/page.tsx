import Link from "next/link";
import { Clara } from "@/components/Clara";
import { EntrarForm } from "../forms";

export const metadata = { title: "Entrar" };

export default function Page() {
  return (
    <>
      <div className="mb-5 flex items-end gap-2">
        <Clara size={56} />
        <p className="mb-3 rounded-[18px] rounded-bl-[6px] bg-surface px-4 py-2.5 text-[15px]">Oi! Vamos ver como ela está hoje?</p>
      </div>
      <h1 className="font-display text-[42px] leading-[1] font-[780]">Que bom te ver</h1>
      <p className="mt-1 mb-7 text-[16px] text-label-2">Entre para ver como foi a ligação de hoje.</p>
      <EntrarForm />
      <p className="mt-8 text-center text-[15px] text-label-2">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-brand">
          Criar conta
        </Link>
      </p>
    </>
  );
}
