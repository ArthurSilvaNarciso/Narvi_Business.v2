import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/auth/session";
import { mode } from "@/lib/env";
import { CallScreen } from "./call";

export const metadata = { title: "Ligação de teste" };

export default async function Page({ searchParams }: { searchParams: Promise<{ exemplo?: string }> }) {
  const { store } = await exigirSessao();
  const [idoso, contatos] = await Promise.all([store.idoso(), store.contatos()]);
  if (!idoso) redirect("/app/boas-vindas");
  const exemplo = Boolean((await searchParams).exemplo);
  return <CallScreen nome={idoso.apelido || idoso.nome.split(" ")[0]} familia={contatos[0]?.nome ?? "sua família"} exemplo={exemplo} ia={mode.anthropic} />;
}
