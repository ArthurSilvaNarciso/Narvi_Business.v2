"use client";

import clsx from "clsx";
import { Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Clara } from "@/components/Clara";
import { falar, pararFala } from "./voz";

/** Relógio grande: ajuda a se situar no dia. */
export function Relogio({ inicial }: { inicial: string }) {
  const [hora, setHora] = useState(inicial);
  useEffect(() => {
    const f = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
    const i = setInterval(() => setHora(f.format(new Date())), 15000);
    return () => clearInterval(i);
  }, []);
  return <p className="font-display num text-[64px] leading-[0.9] font-[800]" aria-label={`Agora são ${hora}`}>{hora}</p>;
}

/** Botão "Letra maior": aumenta tudo na tela e lembra a escolha neste celular. */
export function LetraMaior() {
  const [grande, setGrande] = useState(false);
  useEffect(() => {
    let g = false;
    try { g = localStorage.getItem("td-letra") === "1"; } catch {}
    setGrande(g);
  }, []);
  useEffect(() => {
    const el = document.getElementById("tela-idoso");
    if (el) (el.style as CSSStyleDeclaration & { zoom: string }).zoom = grande ? "1.18" : "";
    try { localStorage.setItem("td-letra", grande ? "1" : "0"); } catch {}
  }, [grande]);
  return (
    <button type="button" onClick={() => setGrande(!grande)} aria-pressed={grande} className={clsx("toque grid h-14 min-w-14 place-items-center rounded-full px-3 font-display text-[24px] font-[780]", grande ? "bg-label text-bg" : "bg-surface text-label")}>
      <span aria-hidden>A<span className="text-[30px]">A</span></span>
      <span className="sr-only">{grande ? "Letra normal" : "Letra maior"}</span>
    </button>
  );
}

/** A Clara cumprimenta; um toque e ela fala em voz alta. */
export function ClaraFala({ titulo, linha, falaTexto }: { titulo: string; linha: React.ReactNode; falaTexto: string }) {
  const [falando, setFalando] = useState(false);
  useEffect(() => () => { pararFala(); }, []);
  const tocar = () => (falando ? (pararFala(), setFalando(false)) : falar(falaTexto, () => setFalando(true), () => setFalando(false)));
  return (
    <button type="button" onClick={tocar} className="toque mt-5 flex w-full items-end gap-3 text-left" aria-label={falando ? "Parar a Clara" : "Ouvir a Clara"}>
      <Clara size={80} falando={falando} />
      <span className="relative mb-3 flex-1 rounded-[26px] rounded-bl-[6px] bg-surface px-5 py-4">
        <span className="font-display block text-[30px] leading-[1.05] font-[760]">{titulo}</span>
        <span className="mt-1 block text-[19px] leading-snug text-label-2">{linha}</span>
        <span className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand"><Volume2 className="size-5" /> {falando ? "Falando… toque para parar" : "Toque para ouvir"}</span>
      </span>
    </button>
  );
}

/** Recado da família: grande, com "Ouvir", e marcado como lido quando aparece. */
export function RecadoCard({ id, autor, texto, quando }: { id: string; autor: string; texto: string; quando: string }) {
  const [falando, setFalando] = useState(false);
  useEffect(() => {
    fetch("/api/aparelho/recado-lido", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {});
  }, [id]);
  return (
    <section aria-label={`Recado de ${autor}`} className="mt-6 rounded-[26px] bg-[#fff4d6] p-5 text-[#2b2410] dark:bg-[#2b2410] dark:text-[#fff4d6]">
      <p className="text-[16px] font-semibold">Recado de {autor} · {quando}</p>
      <p className="font-display mt-2 text-[28px] leading-[1.15] font-[700]">“{texto}”</p>
      <button type="button" onClick={() => (falando ? (pararFala(), setFalando(false)) : falar(`Recado de ${autor}: ${texto}`, () => setFalando(true), () => setFalando(false)))} className="toque mt-4 inline-flex h-14 items-center gap-2 rounded-full bg-[#2b2410] px-6 text-[18px] font-semibold text-[#fff4d6] dark:bg-[#fff4d6] dark:text-[#2b2410]">
        <Volume2 className="size-6" /> {falando ? "Parar" : "Ouvir recado"}
      </button>
    </section>
  );
}
