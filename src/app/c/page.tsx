import clsx from "clsx";
import { Moon, Phone, Sun, Sunset } from "lucide-react";
import { periodoDe } from "@/lib/periodo";
import Link from "next/link";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { diaBR, diaDoMes, diaSemanaLongo, fmtHora, horaBR, mesNome, minutosAgoraBR, rotuloDia, saudacao } from "@/lib/datas";
import { Clara } from "@/components/Clara";
import { minutos } from "@/lib/push/agenda";
import { vapid } from "@/lib/push/enviar";
import { AceiteIdoso } from "./aceite";
import { Jardim } from "./jardim";
import { ClaraFala, LetraMaior, LigarFamilia, RecadoCard, Relogio } from "./painel";
import { RESPOSTAS } from "@/lib/recados/respostas";
import { AtivarLigacoes } from "./ativar";
import { BotaoAjuda, RemediosHoje } from "./cuidado";

export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  link: "Este link não vale mais. Peça um link novo para a sua família.",
  tentativas: "Muitas tentativas seguidas. Espere um pouco e abra o link de novo.",
};

// céu do momento: manhã clara, tarde azul, noite escura (com contraste alto)
const CEU = {
  manha: "bg-gradient-to-b from-[#ffe7a8] to-[#fff3d1] text-[#2a1d00] dark:from-[#4a3608] dark:to-[#2a2008] dark:text-[#ffe7a8]",
  tarde: "bg-gradient-to-b from-[#cfe0ff] to-[#e8f0ff] text-[#0d1f40] dark:from-[#1c3566] dark:to-[#14233f] dark:text-[#dce8ff]",
  noite: "bg-gradient-to-b from-[#1d1b4a] to-[#2d2a66] text-white",
} as const;
const ASTRO = {
  manha: "bg-[#ffc93c] shadow-[0_0_0_18px_rgba(255,201,60,.25),0_0_0_40px_rgba(255,201,60,.12)]",
  tarde: "bg-[#ffb347] shadow-[0_0_0_18px_rgba(255,179,71,.22),0_0_0_40px_rgba(255,179,71,.1)]",
  noite: "bg-[#f4f1de] shadow-[0_0_0_18px_rgba(244,241,222,.10),0_0_0_40px_rgba(244,241,222,.05)]",
} as const;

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
  // até 3 pessoas, na ordem que a família escolheu; só números que dá para discar
  const paraLigar = [...contatos].sort((x, y) => x.ordem - y.ordem).map((c) => ({ nome: c.nome, parentesco: c.parentesco, tel: "+" + c.whatsapp.replace(/\D/g, "") })).filter((c) => c.tel.length >= 11).slice(0, 3);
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
  const per = periodoDe(Number(hora.slice(0, 2)));
  const IconePer = per === "manha" ? Sun : per === "tarde" ? Sunset : Moon;
  const falaTexto = [
    `${saudacao()}${nome ? `, ${nome}` : ""}! Aqui é a Clara.`,
    idoso ? `Eu ligo todo dia às ${fmtHora(idoso.horario).replace("h00", " horas")}.` : "",
    recado ? `Tem recado de ${recado.autor}: ${recado.texto}.` : "",
    proximo ? `Não esqueça do ${proximo.nome}.` : "",
  ].filter(Boolean).join(" ");

  return (
    <main id="tela-idoso" className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pt-6 pb-6 safe-t safe-b">
      <header className={clsx("relative -mx-5 -mt-6 overflow-hidden rounded-b-[40px] px-5 pt-6 pb-14", CEU[per])}>
        <span aria-hidden className={clsx("absolute -top-10 -right-10 size-36 rounded-full", ASTRO[per])} />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <Relogio inicial={hora} />
            <p className="mt-2 flex items-center gap-2 text-[18px] font-medium opacity-90">
              <IconePer className="size-5" /> {diaSemanaLongo(agora).replace(/^./, (c) => c.toUpperCase())}, {diaDoMes(agora)} de {mesNome(agora)}
            </p>
          </div>
          <LetraMaior />
        </div>
      </header>

      <div className="relative -mt-10">
      <ClaraFala
        titulo={`${saudacao()}${nome ? `, ${nome}` : ""}!`}
        linha={idoso ? <>Eu ligo todo dia às <b className="font-display text-[22px] font-[760] text-label">{fmtHora(idoso.horario)}</b>.</> : "Eu ligo todo dia."}
        falaTexto={falaTexto}
      />
      </div>
      <h1 className="sr-only">{saudacao()}{nome ? `, ${nome}` : ""}!</h1>

      {a.aceite ? (
        <>
          {recado && <RecadoCard id={recado.id} autor={recado.autor} texto={recado.texto} quando={`${rotuloDia(new Date(recado.criado_em)).toLowerCase()}, ${horaBR(new Date(recado.criado_em))}`} resposta={recado.resposta ?? null} respostas={RESPOSTAS} />}
          <AtivarLigacoes chavePublica={chave} />
          <RemediosHoje itens={itens} />
          <LigarFamilia contatos={paraLigar} />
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
