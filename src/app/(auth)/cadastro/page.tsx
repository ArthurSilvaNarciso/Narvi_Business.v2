import Link from "next/link";
import { CadastroForm } from "../forms";

export const metadata = { title: "Criar conta" };

export default function Page() {
  return (
    <>
      <h1 className="font-display text-[42px] leading-[1] font-[780]">Crie sua conta</h1>
      <p className="mt-1 mb-7 text-[16px] text-label-2">7 dias grátis. Sem cartão para começar.</p>
      <CadastroForm />
      <p className="mt-8 text-center text-[15px] text-label-2">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-semibold text-brand">
          Entrar
        </Link>
      </p>
    </>
  );
}
