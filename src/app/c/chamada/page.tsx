import { redirect } from "next/navigation";
import { CallScreen } from "@/app/app/chamada/call";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { mode } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clara está ligando" };

export default async function Page() {
  const a = await aparelhoAtual();
  if (!a || !a.aceite) redirect("/c");
  const [idoso, contatos] = await Promise.all([a.store.idoso(), a.store.contatos()]);
  if (!idoso) redirect("/c");
  return <CallScreen nome={nomeCurto(idoso)} familia={contatos[0]?.nome ?? "sua família"} exemplo={false} ia={mode.anthropic} modo="aparelho" />;
}
