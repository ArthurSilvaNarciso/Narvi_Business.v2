import { BellRing, Smartphone, Trash2 } from "lucide-react";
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
        <div className="px-5 pt-2 pb-1">
          <p className="text-[15px] leading-relaxed text-label-2">
            A Clara liga pelo app, <b className="text-label">sem custo de telefone</b>. No horário marcado{idoso ? ` (${fmtHora(idoso.horario)})` : ""}, o celular de {nome} toca como uma chamada. Se não atender, ela tenta mais 2 vezes, a cada 15 minutos, e depois avisa vocês no WhatsApp.
          </p>
        </div>

        <SectionLabel>Como ativar</SectionLabel>
        <Group>
          <ol className="flex flex-col gap-3 px-4 py-4 text-[15px] leading-snug">
            <li><b>1.</b> Crie o link abaixo e mande para o celular de {nome} (pelo WhatsApp, por exemplo).</li>
            <li><b>2.</b> No celular de {nome}, abra o link e toque em <b>Ativar as ligações</b> → <b>Permitir</b>.</li>
            <li><b>3.</b> No iPhone, antes, toque em Compartilhar → <b>Adicionar à Tela de Início</b> e abra pelo ícone.</li>
          </ol>
        </Group>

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
        <p className="px-5 pt-4 text-[13px] text-label-3">Remover um celular desliga o link na hora. O link dá acesso só à conversa com a Clara, nunca aos seus ajustes.</p>
      </div>
    </>
  );
}
