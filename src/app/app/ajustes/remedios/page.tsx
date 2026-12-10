import { NavBar } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { RemediosForm } from "../../forms";

export const metadata = { title: "Remédios" };

export default async function Page() {
  const { store } = await exigirSessao();
  const remedios = await store.remedios();
  return (
    <>
      <NavBar back="/app/ajustes" title="Remédios" />
      <div className="enter px-4 pt-2">
        <RemediosForm remedios={remedios} />
      </div>
    </>
  );
}
