import { Phone } from "lucide-react";
import Link from "next/link";
import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { diaBR, diaDoMes, diaSemanaLongo, fmtHora, mesNome, minutosAgoraBR, saudacao } from "@/lib/datas";
import { Clara } from "@/components/Clara";
import { minutos } from "@/lib/push/agenda";
import { vapid } from "@/lib/push/enviar";
import { AceiteIdoso } from "./aceite";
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
  const [idoso, chave, remedios, tomadas, contatos] = await Promise.all([a.store.idoso(), vapid().then((v) => v.publicKey), a.store.remedios(), a.store.tomadas(diaBR(agora)), a.store.contatos()]);
  const nome = idoso ? nomeCurto(idoso) : "";
  const agoraMin = minutosAgoraBR(agora);
  const itens = remedios.map((r) => {
    const t = tomadas.find((x) => x.nome === r.nome && x.horario === r.horario);
    const chegou = agoraMin >= minutos(r.horario) - 60; // pode confirmar a partir de 1 h antes
    return { nome: r.nome, horario: r.horario, rotulo: `às ${fmtHora(r.horario)}`, status: t?.status ?? ("pendente" as const), chegou };
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pt-8 pb-8 safe-t safe-b">
      <p className="text-[17px] font-medium text-label-2">{diaSemanaLongo(agora).replace(/^./, (c) => c.toUpperCase())}, {diaDoMes(agora)} de {mesNome(agora)}</p>
      <div className="mt-5 flex items-end gap-3">
        <Clara size={76} titulo="Clara" />
        <div className="relative mb-3 flex-1 rounded-[24px] rounded-bl-[6px] bg-surface px-5 py-4">
          <h1 className="font-display text-[30px] leading-[1.05] font-[760]">
            {saudacao()}{nome ? `, ${nome}` : ""}!
          </h1>
          <p className="mt-1 text-[19px] leading-snug text-label-2">
            Eu ligo todo dia{idoso ? <> às <b className="font-display text-[22px] font-[760] text-label">{fmtHora(idoso.horario)}</b></> : ""}.
          </p>
        </div>
      </div>

      {a.aceite ? (
        <>
          <AtivarLigacoes chavePublica={chave} />
          <RemediosHoje itens={itens} />
        </>
      ) : (
        <AceiteIdoso familia={contatos[0]?.nome ?? "sua família"} />
      )}

      <div className="mt-auto flex flex-col gap-4 pt-10">
        {a.aceite && <Link href="/c/chamada" className="flex h-[68px] items-center justify-center gap-3 rounded-full bg-brand text-[21px] font-semibold text-brand-ink active:scale-[0.98]">
          <Phone className="size-7" /> Falar com a Clara agora
        </Link>}
        <BotaoAjuda familia={contatos[0]?.nome ?? "sua família"} />
        <p className="text-center text-[16px] text-label-2">Emergência: <b className="text-label">192</b></p>
      </div>
    </main>
  );
}
