import { BellRing, Link2, Smartphone, Trash2 } from "lucide-react";
import { Group, NavBar, Row, SectionLabel } from "@/components/ui";
import { removerAparelho } from "@/app/app/actions";
import { exigirSessao } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { fmtHora, rotuloDia } from "@/lib/datas";
import { NovoAparelho, TocarAgora } from "./forms";

export const metadata = { title: "Celular de quem recebe a ligação" };

export default async function Page() {
  const { store } = await exigirSessao();
  const [idoso, aparelhos] = await Promise.all([store.idoso(), store.aparelhos()]);
  const nome = idoso ? nomeCurto(idoso) : "a pessoa";
  const ativos = aparelhos.filter((a) => a.push).length;
  return (
    <>
      <NavBar back="/app/ajustes" title="Ligação no celular" />
      <div className="enter pb-8">
        <div className="mx-4 mt-2 grid grid-cols-3 gap-2 text-center">
          {[
            { Icon: Link2, t: "Mande o link" },
            { Icon: Smartphone, t: `${nome} abre` },
            { Icon: BellRing, t: "Toca em Permitir" },
          ].map(({ Icon, t }, i) => (
            <div key={t} className="rounded-[18px] bg-surface px-2 py-4 shadow-[var(--shadow)]">
              <span className="relative mx-auto grid size-11 place-items-center rounded-full bg-brand-soft text-brand-ink-soft">
                <Icon className="size-5" />
                <b className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-brand text-[11px] text-brand-ink">{i + 1}</b>
              </span>
              <p className="mt-2 text-[13.5px] leading-tight font-semibold">{t}</p>
            </div>
          ))}
        </div>
        <p className="px-5 pt-3 text-[14px] text-label-2">
          {idoso ? `Às ${fmtHora(idoso.horario)}` : "Na hora marcada"} o celular toca. Sem resposta, mais 2 tentativas e aviso a vocês.
        </p>

        <SectionLabel>Novo link</SectionLabel>
        <NovoAparelho sugestao={`Celular de ${nome}`.slice(0, 40)} />

        <SectionLabel>Celulares ({aparelhos.length})</SectionLabel>
        {aparelhos.length ? (
          <Group>
            {aparelhos.map((a) => (
              <Row
                key={a.id}
                icon={a.push ? <BellRing className="size-[18px]" /> : <Smartphone className="size-[18px]" />}
                title={a.nome}
                detail={a.push ? `Ativo · recebe a ligação${a.visto_em ? ` · visto ${rotuloDia(new Date(a.visto_em)).toLowerCase()}` : ""}` : a.visto_em ? "Link aberto · falta tocar em Ativar" : "Aguardando abrir o link"}
              >
                <form action={removerAparelho.bind(null, a.id)}>
                  <button aria-label={`Remover ${a.nome}`} className="grid size-10 place-items-center rounded-full text-danger active:bg-danger-soft"><Trash2 className="size-5" /></button>
                </form>
              </Row>
            ))}
          </Group>
        ) : (
          <p className="px-5 text-[15px] text-label-2">Nenhum celular ainda.</p>
        )}

        {ativos > 0 && (
          <>
            <SectionLabel>Teste</SectionLabel>
            <TocarAgora />
          </>
        )}
        <p className="px-5 pt-4 text-[13px] text-label-3">O link abre só a conversa com a Clara. Remover desliga na hora.</p>
      </div>
    </>
  );
}
