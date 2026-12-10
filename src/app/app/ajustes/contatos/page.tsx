import { NavBar } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { ContatosForm } from "../../forms";

export const metadata = { title: "Contatos" };

export default async function Page() {
  const { store } = await exigirSessao();
  const contatos = await store.contatos();
  return (
    <>
      <NavBar back="/app/ajustes" title="Quem recebe os avisos" />
      <div className="enter px-4 pt-2">
        <ContatosForm contatos={contatos} />
      </div>
    </>
  );
}
