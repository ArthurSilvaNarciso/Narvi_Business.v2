import Link from "next/link";
import { RecuperarForm } from "../forms";

export const metadata = { title: "Recuperar senha" };

export default function Page() {
  return (
    <>
      <h1 className="font-display text-[42px] leading-[1] font-[780]">Recuperar senha</h1>
      <p className="mt-1 mb-7 text-[16px] text-label-2">Enviamos um link para você criar uma senha nova.</p>
      <RecuperarForm />
      <p className="mt-8 text-center text-[15px]">
        <Link href="/entrar" className="font-semibold text-brand">
          Voltar para entrar
        </Link>
      </p>
    </>
  );
}
