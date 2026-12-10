import { NavBar } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { IdosoForm } from "../../forms";

export const metadata = { title: "Pessoa acompanhada" };

export default async function Page() {
  const { store } = await exigirSessao();
  const idoso = await store.idoso();
  return (
    <>
      <NavBar back="/app/ajustes" title="Pessoa acompanhada" />
      <div className="enter px-4 pt-2">
        <IdosoForm idoso={idoso} />
      </div>
    </>
  );
}
