import { CheckCircle2, AlertTriangle, PhoneMissed, Phone } from "lucide-react";
import Link from "next/link";
import { Badge, ButtonLink, Empty, Group, LargeTitle, SectionLabel } from "@/components/ui";
import { exigirSessao } from "@/lib/auth/session";
import { diaBR, horaBR, rotuloDia } from "@/lib/datas";
import type { Ligacao } from "@/lib/types";

export const metadata = { title: "Ligações" };

function IconeLigacao({ l }: { l: Ligacao }) {
  const c = l.status === "nao_atendeu" ? "bg-warn-soft text-warn" : l.nivel === "ok" ? "bg-brand-soft text-brand" : l.nivel === "warn" ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger";
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-full ${c}`}>
      {l.status === "nao_atendeu" ? <PhoneMissed className="size-5" /> : l.nivel === "ok" ? <CheckCircle2 className="size-5" /> : <AlertTriangle className="size-5" />}
    </span>
  );
}

export default async function Ligacoes() {
  const { store } = await exigirSessao();
  const ligacoes = await store.ligacoes(200);
  const grupos = new Map<string, Ligacao[]>();
  for (const l of ligacoes) {
    const k = diaBR(new Date(l.inicio));
    grupos.set(k, [...(grupos.get(k) ?? []), l]);
  }
  return (
    <div className="enter">
      <LargeTitle title="Ligações" subtitle={`${ligacoes.length} registradas`} />
      {!ligacoes.length && (
        <Empty icon={<Phone className="size-6" />} title="Nenhuma ligação ainda" action={<ButtonLink href="/app/chamada">Fazer ligação de teste</ButtonLink>}>
          Cada conversa da Clara aparece aqui com o resumo.
        </Empty>
      )}
      {[...grupos.entries()].map(([dia, ls]) => (
        <section key={dia}>
          <SectionLabel>{rotuloDia(new Date(ls[0].inicio))}</SectionLabel>
          <Group>
            {ls.map((l) => (
              <Link key={l.id} href={`/app/ligacoes/${l.id}`} className="flex gap-3 px-4 py-3.5 active:bg-surface-2 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-sep">
                <IconeLigacao l={l} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="num flex-1 text-[16px] font-semibold">
                      {horaBR(new Date(l.inicio))}
                      <span className="font-normal text-label-2"> · {l.status === "nao_atendeu" ? "não atendeu" : `${Math.max(1, Math.round(l.duracao_seg / 60))} min`}</span>
                    </p>
                    {l.teste && <Badge>teste</Badge>}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[14.5px] text-label-2">{l.resumo}</p>
                </div>
              </Link>
            ))}
          </Group>
        </section>
      ))}
    </div>
  );
}
