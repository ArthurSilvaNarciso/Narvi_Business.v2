import { BellRing, Eye, Trash2, UserRound } from "lucide-react";
import { Group, NavBar, Row, SectionLabel } from "@/components/ui";
import { removerFamiliarLink } from "@/app/app/actions";
import { exigirSessao } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { rotuloDia } from "@/lib/datas";
import { ConvidarFamiliar } from "./forms";

export const metadata = { title: "Família que acompanha" };

export default async function Page() {
  const { store } = await exigirSessao();
  const [idoso, familiares] = await Promise.all([store.idoso(), store.familiares()]);
  const pessoa = idoso ? nomeCurto(idoso) : "a pessoa";
  return (
    <>
      <NavBar back="/app/ajustes" title="Família" />
      <div className="enter pb-8">
        <div className="mx-4 mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-[18px] bg-surface p-4"><Eye className="size-5 text-brand" /><p className="mt-2 text-[14px] leading-snug font-semibold">Veem os resumos e os remédios</p></div>
          <div className="rounded-[18px] bg-surface p-4"><BellRing className="size-5 text-brand" /><p className="mt-2 text-[14px] leading-snug font-semibold">Recebem os alertas no celular</p></div>
        </div>
        <p className="px-5 pt-3 text-[14px] text-label-2">Sem criar conta. Não veem a conversa completa nem mudam nada.</p>

        <SectionLabel>Convidar</SectionLabel>
        <ConvidarFamiliar pessoa={pessoa} />

        <SectionLabel>Acompanhando ({familiares.length})</SectionLabel>
        {familiares.length ? (
          <Group>
            {familiares.map((f) => (
              <Row key={f.id} icon={<UserRound className="size-[18px]" />} title={f.nome} detail={f.push ? "Recebe alertas" : f.visto_em ? `Abriu ${rotuloDia(new Date(f.visto_em)).toLowerCase()}` : "Ainda não abriu o link"}>
                <form action={removerFamiliarLink.bind(null, f.id)}>
                  <button aria-label={`Remover ${f.nome}`} className="grid size-10 place-items-center rounded-full text-danger active:bg-danger-soft"><Trash2 className="size-5" /></button>
                </form>
              </Row>
            ))}
          </Group>
        ) : (
          <p className="px-5 text-[15px] text-label-2">Ninguém ainda.</p>
        )}
      </div>
    </>
  );
}
