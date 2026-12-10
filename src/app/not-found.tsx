import Link from "next/link";
import { Clara } from "@/components/Clara";

export const metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col items-center justify-center px-6 text-center">
      <Clara size={88} />
      <p className="font-display mt-6 text-[64px] leading-none font-[800]">404</p>
      <h1 className="font-display mt-2 text-[26px] font-[720]">Essa página não existe</h1>
      <p className="mt-2 text-[16px] text-label-2">O endereço pode ter mudado ou foi digitado errado.</p>
      <Link href="/" className="toque mt-7 inline-flex h-12 items-center rounded-full bg-brand px-6 text-[16px] font-semibold text-brand-ink">Voltar ao início</Link>
    </main>
  );
}
