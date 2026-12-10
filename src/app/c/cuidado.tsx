"use client";

import clsx from "clsx";
import { Check, HeartHandshake, Moon, Sun, Sunset } from "lucide-react";
import { PERIODO, periodoDe } from "@/lib/periodo";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Item = { nome: string; horario: string; rotulo: string; status: "pendente" | "lembrado" | "tomou" | "pulou"; chegou: boolean };

/** Remédios de hoje, com "Já tomei" em botão grande. */
export function RemediosHoje({ itens }: { itens: Item[] }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [feitos, setFeitos] = useState<Record<string, boolean>>({});

  async function tomei(i: Item) {
    const k = i.horario + i.nome;
    setEnviando(k);
    setErro("");
    try {
      const r = await fetch("/api/aparelho/tomei", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ horario: i.horario, nome: i.nome, status: "tomou" }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? "Não deu certo. Tente de novo.");
      setFeitos((f) => ({ ...f, [k]: true }));
      navigator.vibrate?.(40);
      router.refresh();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(null);
    }
  }

  if (!itens.length) return null;
  return (
    <section className="mt-8" aria-labelledby="rem-titulo">
      <h2 id="rem-titulo" className="font-display text-[26px] font-[760]">Seus remédios de hoje</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {itens.map((i) => {
          const k = i.horario + i.nome;
          const ok = i.status === "tomou" || feitos[k];
          const per = periodoDe(i.horario);
          const P = PERIODO[per];
          const Icone = per === "manha" ? Sun : per === "tarde" ? Sunset : Moon;
          return (
            <li key={k} className={clsx("flex items-center gap-4 rounded-[24px] border-l-[6px] p-4 transition-colors duration-300", ok ? "border-brand bg-brand-soft" : clsx(P.borda, "bg-surface shadow-[var(--shadow-card)]"))}>
              <span className={clsx("grid size-12 shrink-0 place-items-center rounded-full", ok ? "bg-brand text-brand-ink" : clsx(P.suave, P.texto), feitos[k] && "pop")}>
                {ok ? <Check className="size-7" /> : <Icone className="size-6" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[20px] leading-tight font-semibold break-words">{i.nome}</p>
                <p className="mt-0.5 text-[17px] text-label-2">{ok ? "Tomado" : <>{P.nome}, {i.rotulo}</>}</p>
              </div>
              {!ok && i.chegou && (
                <button onClick={() => tomei(i)} disabled={enviando === k} className="toque h-14 shrink-0 rounded-full bg-brand px-5 text-[18px] font-semibold text-brand-ink disabled:opacity-60">
                  {enviando === k ? "…" : "Já tomei"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {erro && <p role="alert" className="mt-3 text-[17px] text-danger">{erro}</p>}
    </section>
  );
}

/** Botão de ajuda: avisa a família na hora. Tem confirmação para evitar toque sem querer. */
export function BotaoAjuda({ familia }: { familia: string }) {
  const [fase, setFase] = useState<"inicio" | "confirmar" | "enviando" | "feito" | "erro">("inicio");
  const [msg, setMsg] = useState("");
  const caixa = useRef<HTMLDivElement>(null);
  // a confirmação e o resultado aparecem embaixo: leva a tela até eles
  useEffect(() => { if (fase !== "inicio") caixa.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [fase]);

  async function pedir() {
    setFase("enviando");
    try {
      const r = await fetch("/api/aparelho/ajuda", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok && r.status !== 429) throw new Error(j.erro ?? "Não foi possível avisar.");
      setMsg(r.status === 429 ? j.erro : `Avisamos ${j.familia ?? familia}.`);
      setFase("feito");
    } catch (e) {
      setMsg((e as Error).message);
      setFase("erro");
    }
  }

  if (fase === "feito" || fase === "erro")
    return (
      <div ref={caixa} role="alert" className={clsx("rounded-[24px] p-5", fase === "feito" ? "bg-brand-soft" : "bg-danger-soft")}>
        <p className="text-[21px] leading-snug font-semibold">{msg}</p>

        <a href="tel:192" className="mt-3 flex h-[64px] items-center justify-center rounded-full bg-danger text-[24px] font-bold text-white">Ligar 192</a>
      </div>
    );

  if (fase === "confirmar" || fase === "enviando")
    return (
      <div ref={caixa} className="rounded-[24px] bg-danger-soft p-5">
        <p className="text-[21px] leading-snug font-semibold">Avisar {familia} agora?</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button onClick={() => setFase("inicio")} disabled={fase === "enviando"} className="h-[60px] rounded-full bg-surface text-[19px] font-semibold">Cancelar</button>
          <button onClick={pedir} disabled={fase === "enviando"} className="h-[60px] rounded-full bg-danger text-[19px] font-semibold text-white disabled:opacity-60">{fase === "enviando" ? "Avisando…" : "Sim, avisar"}</button>
        </div>
      </div>
    );

  return (
    <button onClick={() => setFase("confirmar")} className="flex h-[64px] w-full items-center justify-center gap-3 rounded-full border-2 border-danger text-[20px] font-bold text-danger active:bg-danger-soft">
      <HeartHandshake className="size-7" /> Preciso de ajuda
    </button>
  );
}
