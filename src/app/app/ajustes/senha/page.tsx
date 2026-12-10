import { NavBar } from "@/components/ui";
import { TrocarSenhaForm } from "@/app/(auth)/forms";

export const metadata = { title: "Trocar senha" };

export default function Page() {
  return (
    <>
      <NavBar back="/app/ajustes" title="Trocar senha" />
      <div className="enter px-4 pt-2">
        <TrocarSenhaForm />
      </div>
    </>
  );
}
