import { Phone } from "lucide-react";
import Link from "next/link";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { diaBR, diaDoMes, diaSemanaLongo, fmtHora, horaBR, mesNome, minutosAgoraBR, rotuloDia, saudacao } from "@/lib/datas";
import { Clara } from "@/components/Clara";
import { minutos } from "@/lib/push/agenda";
import { vapid } from "@/lib/push/enviar";
import { AceiteIdoso } from "./aceite";
import { Jardim } from "./jardim";
import { ClaraFala, LetraMaior, RecadoCard, Relogio } from "./painel";
import { AtivarLigacoes } from "./ativar";
import { BotaoAjuda, RemediosHoje } from "./cuidado";

export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  link: "Este link não vale mais. Peça um link novo para a sua família.",
  tentativas: "Muitas tentativas seguidas. Espere um pouco e abra o link de novo.",
};

export default async function CelularDoIdoso({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const a = await aparelhoAtual();

  if (!a) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-5 px-8 text-center safe-t safe-b">
        <Clara size={96} />
        <h1 className="font-display text-[36px] leading-[1] font-[780]">Oi! Eu sou a Clara.</h1>
        {erro && ERROS[erro] && <p role="alert" className="rounded-[16px] bg-warn-soft px-4 py-3 text-[18px] text-warn">{ERROS[erro]}</p>}
        <p className="text-[19px] leading-relaxed text-label-2">Abra aqui o link que a sua família mandou.</p>
        <Link href="/" className="text-[15px] text-label-3 underline">Conhecer o Tododia</Link>
      </main>
    );
  }

  const agora = new Date();
  const [idoso, chave, remedios, tomadas, contatos, ligacoes, recados] = await Promise.all([
    a.store.idoso(), vapid().then((v) => v.publicKey), a.store.remedios(), a.store.tomadas(diaBR(agora)), a.store.contatos(), a.store.ligacoes(20), a.store.recados(3),
  ]);
  const nome = idoso ? nomeCurto(idoso) : "";
  const familia = contatos[0]?.nome ?? "sua família";
  const agoraMin = minutosAgoraBR(agora);
  const itens = remedios.map((r) => {
    const t = tomadas.find((x) => x.nome === r.nome && x.horario === r.horario);
    const chegou = agoraMin >= minutos(r.horario) - 60; // pode confirmar a partir de 1 h antes
    return { nome: r.nome, horario: r.horario, rotulo: `às ${fmtHora(r.horario)}`, status: t?.status ?? ("pendente" as const), chegou };
  });
  // dias com conversa nos últimos 7 dias (para o jardim)
  const semana = new Set(ligacoes.filter((l) => !l.teste && l.transcricao.length > 0 && Date.now() - Date.parse(l.inicio) < 7 * 864e5).map((l) => diaBR(new Date(l.inicio)))).size;
  const recado = recados.find((r) => Date.now() - Date.parse(r.criado_em) < 3 * 864e5);
  const proximo = itens.find((i) => i.chegou && i.status !== "tomou");
  const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(agora);
  const falaTexto = [
    `${saudacao()}${nome ? `, ${nome}` : ""}! Aqui é a Clara.`,
    idoso ? `Eu ligo todo dia às ${fmtHora(idoso.horario).replace("h00", " horas")}.` : "",
    recado ? `Tem recado de ${recado.autor}: ${recado.texto}.` : "",
    proximo ? `Não esqueça do ${proximo.nome}.` : "",
  ].filter(Boolean).join(" ");

  return (
    <main id="tela-idoso" className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pt-6 pb-6 safe-t safe-b">
      <header className="flex items-start justify-between gap-3">
        <div>
          <Relogio inicial={hora} />
          <p className="mt-2 text-[18px] font-medium text-label-2">{diaSemanaLongo(agora).replace(/^./, (c) => c.toUpperCase())}, {diaDoMes(agora)} de {mesNome(agora)}</p>
        </div>
        <LetraMaior />
      </header>

      <ClaraFala
        titulo={`${saudacao()}${nome ? `, ${nome}` : ""}!`}
        linha={idoso ? <>Eu ligo todo dia às <b className="font-display text-[22px] font-[760] text-label">{fmtHora(idoso.horario)}</b>.</> : "Eu ligo todo dia."}
        falaTexto={falaTexto}
      />
      <h1 className="sr-only">{saudacao()}{nome ? `, ${nome}` : ""}!</h1>

      {a.aceite ? (
        <>
          {recado && <RecadoCard id={recado.id} autor={recado.autor} texto={recado.texto} quando={`${rotuloDia(new Date(recado.criado_em)).toLowerCase()}, ${horaBR(new Date(recado.criado_em))}`} />}
          <AtivarLigacoes chavePublica={chave} />
          <RemediosHoje itens={itens} />
          <Jardim dias={semana} />
        </>
      ) : (
        <AceiteIdoso familia={familia} />
      )}

      <div className="mt-8 flex flex-col gap-3">
        <BotaoAjuda familia={familia} />
        <p className="text-center text-[16px] text-label-2">Emergência: <b className="text-label">192</b></p>
      </div>

      {a.aceite && (
        // o botão principal fica sempre à mão, no mesmo lugar
        <div className="sticky bottom-0 -mx-5 mt-4 bg-gradient-to-t from-bg from-60% to-transparent px-5 pt-6 pb-2">
          <Link href="/c/chamada" className="toque flex h-[72px] items-center justify-center gap-3 rounded-full bg-brand text-[22px] font-semibold text-brand-ink shadow-[0_12px_28px_-14px_rgba(14,122,78,.8)]">
            <Phone className="size-7" /> Falar com a Clara agora
          </Link>
        </div>
      )}
    </main>
  );
}
