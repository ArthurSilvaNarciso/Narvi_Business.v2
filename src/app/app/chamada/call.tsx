"use client";

import clsx from "clsx";
import { AlertTriangle, CheckCircle2, Keyboard, Mic, MicOff, Phone, PhoneOff, Send, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Clara } from "@/components/Clara";
import type { Fala, Ligacao } from "@/lib/types";

type Fase = "tocando" | "conversa" | "encerrando" | "fim";
type Rec = { start(): void; stop(): void; abort(): void; lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>; resultIndex: number }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

const EXEMPLO: Fala[] = [
  { quem: "clara", texto: "Bom dia, Dona Lúcia! Aqui é a Clara, a assistente virtual que a Marta colocou pra ligar todo dia. Como a senhora dormiu?" },
  { quem: "idoso", texto: "Ah, bom dia, Clara. Dormi bem, graças a Deus. Só acordei uma vez de madrugada." },
  { quem: "clara", texto: "Que bom! E a losartana da manhã, a senhora já tomou?" },
  { quem: "idoso", texto: "Ih, ainda não. Ia tomar depois do café." },
  { quem: "clara", texto: "Sem problema. Toma como o médico receitou, tá? E a novela ontem, teve novidade?" },
  { quem: "idoso", texto: "Teve sim! E sabe quem vem almoçar comigo domingo? O Pedrinho!" },
  { quem: "clara", texto: "Que delícia, domingo com o neto! E a senhora está sentindo alguma dor ou alguma coisa diferente hoje?" },
  { quem: "idoso", texto: "Só o joelho, que reclama um pouquinho quando eu desço a escada." },
  { quem: "clara", texto: "Entendi. Vou contar pra Marta, tá? Se piorar ou se a senhora cair, liga 192 ou chama a vizinha. Amanhã eu ligo de novo às nove. Um beijo!" },
  { quem: "idoso", texto: "Outro, minha filha. Obrigada." },
];

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function vozes() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return { clara: null, idosa: null };
  const vs = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("pt"));
  const br = vs.filter((v) => v.lang.toLowerCase() === "pt-br");
  const pool = br.length ? br : vs;
  return { clara: pool.find((v) => /luciana|francisca|female|feminina|google/i.test(v.name)) ?? pool[0] ?? null, idosa: pool[1] ?? pool[0] ?? null };
}

function falar(texto: string, quem: "clara" | "idoso", ligado: boolean): Promise<void> {
  return new Promise((ok) => {
    if (!ligado || typeof window === "undefined" || !("speechSynthesis" in window)) return setTimeout(ok, Math.min(5200, 600 + texto.length * 38));
    const u = new SpeechSynthesisUtterance(texto);
    const v = vozes();
    u.lang = "pt-BR";
    u.voice = quem === "clara" ? v.clara : v.idosa;
    u.rate = quem === "clara" ? 1.02 : 0.92;
    u.pitch = quem === "clara" ? 1.08 : 0.85;
    const fim = setTimeout(ok, 9000 + texto.length * 80);
    u.onend = u.onerror = () => { clearTimeout(fim); ok(); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

/** Toque de chamada gerado no próprio navegador (sem arquivo de áudio). */
function tocarCampainha() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return () => {};
    const ctx = new AC();
    let parado = false;
    const anel = () => {
      if (parado) return;
      const t = ctx.currentTime;
      for (const [ini, fim] of [[0, 0.4], [0.6, 1.0]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = 440;
        const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 480;
        g.gain.setValueAtTime(0, t + ini); g.gain.linearRampToValueAtTime(0.18, t + ini + 0.02); g.gain.setValueAtTime(0.18, t + fim - 0.02); g.gain.linearRampToValueAtTime(0, t + fim);
        o.connect(g); o2.connect(g); g.connect(ctx.destination);
        o.start(t + ini); o2.start(t + ini); o.stop(t + fim); o2.stop(t + fim);
      }
      navigator.vibrate?.([400, 200, 400]);
    };
    anel();
    const i = setInterval(anel, 3000);
    return () => { parado = true; clearInterval(i); ctx.close().catch(() => {}); navigator.vibrate?.(0); };
  } catch {
    return () => {};
  }
}

export function CallScreen({ nome, familia, exemplo, ia, modo = "familia" }: { nome: string; familia: string; exemplo: boolean; ia: boolean; modo?: "familia" | "aparelho" }) {
  const real = modo === "aparelho";
  const inicio = real ? "/c" : "/app";
  const router = useRouter();
  const [fase, setFase] = useState<Fase>("tocando");
  const [falas, setFalas] = useState<Fala[]>([]);
  const [seg, setSeg] = useState(0);
  const [som, setSom] = useState(true);
  const [teclado, setTeclado] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [parcial, setParcial] = useState("");
  const [pensando, setPensando] = useState(false);
  const [voz, setVoz] = useState<"clara" | "idoso" | null>(null);
  const [aviso, setAviso] = useState("");
  const [res, setRes] = useState<{ ligacao: Ligacao; envios: { nome: string; status: string }[] } | null>(null);
  const t0 = useRef(0);
  const vivo = useRef(true);
  const falasRef = useRef<Fala[]>([]);
  const somRef = useRef(true);
  const rec = useRef<Rec | null>(null);
  const fimRef = useRef<HTMLDivElement>(null);
  const ouvirDepois = useRef<(() => void) | null>(null);
  const temMic = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  useEffect(() => { somRef.current = som; if (!som && typeof window !== "undefined") window.speechSynthesis?.cancel(); }, [som]);
  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [falas, parcial, pensando]);
  useEffect(() => {
    vivo.current = true;
    window.speechSynthesis?.getVoices();
    return () => { vivo.current = false; window.speechSynthesis?.cancel(); rec.current?.abort(); };
  }, []);
  useEffect(() => {
    if (!real || fase !== "tocando") return;
    return tocarCampainha();
  }, [real, fase]);
  useEffect(() => {
    if (fase !== "conversa") return;
    const i = setInterval(() => setSeg(Math.floor((Date.now() - t0.current) / 1000)), 500);
    return () => clearInterval(i);
  }, [fase]);

  const add = (f: Fala) => { falasRef.current = [...falasRef.current, f]; setFalas(falasRef.current); };

  const encerrar = useCallback(async (atendeu = true) => {
    if (!vivo.current) return;
    rec.current?.abort();
    window.speechSynthesis?.cancel();
    setFase("encerrando");
    if (exemplo) { setFase("fim"); return; }
    try {
      const r = await fetch("/api/clara/finalizar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ falas: falasRef.current.slice(-40), duracao_seg: atendeu ? Math.floor((Date.now() - t0.current) / 1000) : 0, atendeu, modo }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro ?? "Falha ao salvar");
      setRes(j);
      setFase("fim");
      router.refresh();
    } catch (e) {
      setAviso((e as Error).message);
      setFase("fim");
    }
  }, [exemplo, router, modo]);

  const vezDaClara = useCallback(async () => {
    setPensando(true);
    try {
      const r = await fetch("/api/clara/fala", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ falas: falasRef.current.slice(-30), modo }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro ?? "A Clara não respondeu.");
      if (!vivo.current) return;
      setPensando(false);
      add({ quem: "clara", texto: j.texto });
      setVoz("clara");
      await falar(j.texto, "clara", somRef.current);
      setVoz(null);
      if (j.fim) await encerrar(true);
      else if (real && vivo.current) ouvirDepois.current?.();
    } catch (e) {
      setPensando(false);
      setAviso((e as Error).message);
    }
  }, [encerrar, modo, real]);

  const responder = useCallback(async (texto: string) => {
    const t = texto.trim().slice(0, 600);
    if (!t || pensando) return;
    add({ quem: "idoso", texto: t });
    setParcial("");
    await vezDaClara();
  }, [pensando, vezDaClara]);

  async function rodarExemplo() {
    for (const f of EXEMPLO) {
      if (!vivo.current) return;
      if (f.quem === "clara") { setPensando(true); await new Promise((r) => setTimeout(r, 500)); setPensando(false); }
      add(f);
      setVoz(f.quem);
      await falar(f.texto, f.quem, somRef.current);
      setVoz(null);
    }
    if (vivo.current) setFase("fim");
  }

  function atender() {
    t0.current = Date.now();
    setFase("conversa");
    if (exemplo) rodarExemplo();
    else vezDaClara();
  }

  function microfone() {
    if (ouvindo) { rec.current?.stop(); return; }
    const C = (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => Rec }).webkitSpeechRecognition;
    if (!C) { setTeclado(true); return; }
    window.speechSynthesis?.cancel();
    const r = new C();
    r.lang = "pt-BR"; r.interimResults = true; r.continuous = false;
    let final = "";
    r.onresult = (e) => {
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const x = e.results[i];
        if (x.isFinal) final += x[0].transcript; else inter += x[0].transcript;
      }
      setParcial((final + " " + inter).trim());
    };
    r.onerror = (e) => { setAviso(e.error === "not-allowed" ? "Permita o microfone ou use o teclado." : "Não consegui ouvir. Tente de novo."); };
    r.onend = () => { setOuvindo(false); if (final.trim()) responder(final); };
    rec.current = r;
    setAviso("");
    setOuvindo(true);
    r.start();
  }

  // No celular do idoso o microfone abre sozinho depois que a Clara fala (mãos livres).
  ouvirDepois.current = () => { if (temMic && !teclado) { try { microfone(); } catch { /* segue pelo botão */ } } };

  const nivelAtual = res?.ligacao.nivel;

  return (
    <div className="fixed inset-0 z-40 mx-auto flex max-w-[480px] flex-col bg-[radial-gradient(120%_70%_at_50%_0%,#0f4a33_0%,#08241a_48%,#050d0a_100%)] text-white">
      <div className="safe-t" />
      {/* Cabeçalho da chamada */}
      <div className={clsx("flex flex-col items-center px-6 text-center transition-all", fase === "tocando" ? "pt-20" : "pt-8")}>
        <div className={clsx("relative grid place-items-center rounded-full transition-all", fase === "tocando" ? "ring-pulse size-32" : "size-[72px]", fase === "conversa" && voz === "clara" && "halo")}>
          <Clara size={fase === "tocando" ? 128 : 72} falando={fase === "conversa" && voz === "clara"} />
        </div>
        <h1 className={clsx("font-display mt-4 font-[720] transition-all", fase === "tocando" ? "text-[44px]" : "text-[28px]")}>Clara</h1>
        {fase === "conversa" && (
          <span className={clsx("barras mt-2 text-[#3ad79a]", (voz || ouvindo) && "on", !voz && !ouvindo && "opacity-30")} aria-hidden>
            <i /><i /><i /><i /><i />
          </span>
        )}
        <p className="num mt-1 text-[15px] text-white/60">
          {fase === "tocando" ? (exemplo ? "Ligação de exemplo" : real ? "está ligando…" : "Tododia · chamada de voz") : fase === "conversa" ? fmt(seg) : fase === "encerrando" ? "Encerrando…" : "Chamada encerrada"}
        </p>
      </div>

      {fase === "tocando" && (
        <div className="mt-auto px-8 pb-14">
          <p className="mx-auto mb-12 max-w-[300px] text-center text-[15px] text-white/60">
            {exemplo ? "Ouça uma ligação real de exemplo entre a Clara e a Dona Lúcia." : real ? `${nome}, a Clara quer saber como você está hoje.` : `Você faz o papel de ${nome}. Atenda e converse com a Clara por voz ou digitando.`}
          </p>
          <div className="flex justify-between">
            <button onClick={() => (exemplo || real ? router.push(inicio) : encerrar(false))} className="flex flex-col items-center gap-2 text-[13px] text-white/80" aria-label="Recusar">
              <span className="grid size-[74px] place-items-center rounded-full bg-[#ff3b30]"><PhoneOff className="size-8" /></span>
              Recusar
            </button>
            <button onClick={atender} className="flex flex-col items-center gap-2 text-[13px] text-white/80" aria-label="Atender">
              <span className="grid size-[74px] place-items-center rounded-full bg-[#34c759]"><Phone className="size-8" /></span>
              Atender
            </button>
          </div>
        </div>
      )}

      {fase === "conversa" && (
        <>
          <div className="no-scrollbar mt-6 flex-1 overflow-y-auto px-5" aria-live="polite">
            <ol className="flex flex-col gap-3 pb-4">
              {falas.map((f, i) => {
                const recente = i >= falas.length - 2;
                return (
                  <li key={i} className={clsx("enter max-w-[90%] leading-snug transition-all", f.quem === "clara" ? "self-start" : "self-end text-right", i === falas.length - 1 ? "text-[22px] font-medium opacity-100" : recente ? "text-[17px]" : "text-[15px] opacity-60")}>
                    <span className="mb-0.5 block text-[12px] font-medium tracking-wide text-white/45 uppercase">{f.quem === "clara" ? "Clara" : exemplo ? "Dona Lúcia" : real ? "Você" : `${nome} (você)`}</span>
                    {f.texto}
                  </li>
                );
              })}
              {pensando && <li className="self-start text-[17px] text-white/50"><span className="inline-flex gap-1"><i className="size-1.5 animate-bounce rounded-full bg-white/60" /><i className="size-1.5 animate-bounce rounded-full bg-white/60 [animation-delay:.15s]" /><i className="size-1.5 animate-bounce rounded-full bg-white/60 [animation-delay:.3s]" /></span></li>}
              {parcial && <li className="self-end text-right text-[17px] text-white/60 italic">{parcial}</li>}
            </ol>
            <div ref={fimRef} />
          </div>

          {aviso && <p role="alert" className="mx-5 mb-2 rounded-[14px] bg-white/10 px-4 py-2.5 text-center text-[14px] text-white/85">{aviso}</p>}

          {!exemplo && teclado && (
            <form onSubmit={(e) => { e.preventDefault(); const el = e.currentTarget.elements.namedItem("t") as HTMLInputElement; responder(el.value); el.value = ""; }} className="mx-5 mb-3 flex gap-2">
              <input name="t" autoFocus maxLength={600} autoComplete="off" placeholder={`Responda como ${nome}…`} aria-label="Sua resposta" className="h-12 flex-1 rounded-full bg-white/12 px-5 text-[16px] text-white outline-none placeholder:text-white/45 focus:bg-white/18" />
              <button aria-label="Enviar resposta" disabled={pensando} className="grid size-12 place-items-center rounded-full bg-white text-black disabled:opacity-40"><Send className="size-5" /></button>
            </form>
          )}

          <div className="px-8 pt-2 pb-10 safe-b">
            <div className="mb-7 flex justify-between">
              {[
                { on: !teclado ? false : true, fn: () => setTeclado(!teclado), Icon: Keyboard, label: "Teclado", hide: exemplo },
                { on: ouvindo, fn: microfone, Icon: ouvindo ? Mic : temMic ? Mic : MicOff, label: ouvindo ? "Ouvindo…" : real ? "Toque e fale" : "Falar", hide: exemplo, big: true },
                { on: !som, fn: () => setSom(!som), Icon: som ? Volume2 : VolumeX, label: som ? "Áudio" : "Mudo" },
              ].map((b) => (
                <button key={b.label} onClick={b.fn} disabled={b.hide || (b.big && pensando)} className={clsx("flex w-20 flex-col items-center gap-2 text-[12.5px] text-white/80 disabled:opacity-30", b.hide && "invisible")} aria-pressed={b.on}>
                  <span className={clsx("grid size-[66px] place-items-center rounded-full backdrop-blur transition", b.on ? (b.big ? "bg-[#34c759] text-white" : "bg-white text-black") : "bg-white/14")}>
                    <b.Icon className="size-7" />
                  </span>
                  {b.label}
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <button onClick={() => (exemplo ? router.push(inicio) : encerrar(true))} aria-label="Desligar" className="grid size-[74px] place-items-center rounded-full bg-[#ff3b30]">
                <PhoneOff className="size-8" />
              </button>
            </div>
          </div>
        </>
      )}

      {fase === "encerrando" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-white/70">
          <span className="size-8 animate-spin rounded-full border-2 border-white/70 border-r-transparent" />
          {real ? "Encerrando a ligação…" : <>Preparando o resumo para {familia}…</>}
        </div>
      )}

      {fase === "fim" && (
        <div className="enter mt-8 flex flex-1 flex-col px-5 pb-8 safe-b">
          <div className="rounded-[22px] bg-white p-5 text-[#0b0b0f]">
            {real ? (
              res ? (
                <>
                  <p className="text-[22px] leading-snug font-semibold">Obrigada pela conversa, {nome}!</p>
                  <p className="mt-2 text-[18px] leading-relaxed text-[#3c3c43]">Amanhã a Clara liga de novo. Se precisar de ajuda antes, ligue para {familia} ou para o 192.</p>
                </>
              ) : (
                <p className="text-[18px] text-[#d1291b]">{aviso || "Não foi possível salvar a ligação."}</p>
              )
            ) : exemplo ? (
              <>
                <p className="text-[13px] font-medium text-[#5f5f66]">Resumo que a Marta recebeu no WhatsApp</p>
                <p className="mt-2 text-[16px] leading-relaxed">Dona Lúcia dormiu bem e estava animada: o Pedrinho vem almoçar no domingo. A losartana ainda não tinha sido tomada; ela disse que tomaria depois do café.</p>
                <p className="mt-3 flex items-start gap-2 rounded-[14px] bg-[#fff3df] p-3 text-[14px] text-[#5c3700]"><AlertTriangle className="mt-0.5 size-4 shrink-0" />Atenção: comentou que o joelho dói quando desce a escada. Vale ligar para ela hoje.</p>
              </>
            ) : res ? (
              <>
                <div className="flex items-center gap-2">
                  {nivelAtual === "ok" ? <CheckCircle2 className="size-5 text-[#0a7f55]" /> : <AlertTriangle className={clsx("size-5", nivelAtual === "urg" ? "text-[#d1291b]" : "text-[#a35f00]")} />}
                  <p className="text-[13px] font-medium text-[#5f5f66]">{nivelAtual === "ok" ? "Tudo bem" : nivelAtual === "warn" ? "Atenção" : "Alerta urgente"} · resumo salvo</p>
                </div>
                <p className="mt-2 text-[16px] leading-relaxed">{res.ligacao.resumo}</p>
                {res.ligacao.nivel === "urg" && (
                  <ol className="mt-3 flex flex-col gap-1.5 rounded-[14px] bg-[#feeceb] p-3 text-[13.5px] text-[#7a1710]">
                    <li><b>Agora:</b> alerta no WhatsApp e no celular de {familia}.</li>
                    <li><b>Ao mesmo tempo:</b> todos os contatos cadastrados recebem o aviso.</li>
                    <li><b>Emergência:</b> SAMU 192.</li>
                  </ol>
                )}
                <p className="mt-3 text-[13px] text-[#5f5f66]">
                  {res.envios.length ? res.envios.map((e) => `${e.nome}: ${e.status === "enviada" ? "enviado no WhatsApp" : e.status === "simulada" ? "envio simulado (WhatsApp em modo de teste)" : "falha no envio"}`).join(" · ") : "Nenhum contato recebe WhatsApp."}
                </p>
              </>
            ) : (
              <p className="text-[15px] text-[#d1291b]">{aviso || "Não foi possível salvar a ligação."}</p>
            )}
          </div>
          <div className="mt-auto flex flex-col gap-2 pt-6">
            {res && !real && <Link href={`/app/ligacoes/${res.ligacao.id}`} className="flex h-12 items-center justify-center rounded-full bg-white text-[16px] font-semibold text-black">Ver ligação completa</Link>}
            <Link href={inicio} className="flex h-12 items-center justify-center rounded-full bg-white/12 text-[16px] font-semibold">Voltar ao início</Link>
          </div>
          {!ia && !exemplo && !real && <p className="mt-4 text-center text-[12px] text-white/40">A Clara está em modo roteiro. Com a chave da Anthropic ela conversa livremente.</p>}
        </div>
      )}
    </div>
  );
}
