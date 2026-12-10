"use client";

import { BellRing, CheckCircle2, Share, ShieldAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { enviarInscricao, inscrever, registroAtual, suportePush } from "@/lib/push/cliente";

type Estado = "verificando" | "sem-suporte" | "instalar-iphone" | "desligado" | "ativando" | "negado" | "ativo" | "erro";

/** Liga as notificações deste celular: é por elas que a Clara "toca" na hora marcada. */
export function AtivarLigacoes({ chavePublica }: { chavePublica: string }) {
  const [estado, setEstado] = useState<Estado>("verificando");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const sup = suportePush();
      if (sup !== "ok") return setEstado(sup);
      try {
        const { sub } = await registroAtual();
        if (sub && Notification.permission === "granted") {
          await enviarInscricao("/api/aparelho/push", sub).catch(() => {});
          return setEstado("ativo");
        }
        setEstado(Notification.permission === "denied" ? "negado" : "desligado");
      } catch {
        setEstado("sem-suporte");
      }
    })();
  }, []);

  const ativar = useCallback(async () => {
    setEstado("ativando");
    setMsg("");
    try {
      const { perm, sub } = await inscrever(chavePublica);
      if (!sub) return setEstado(perm === "denied" ? "negado" : "desligado");
      await enviarInscricao("/api/aparelho/push", sub);
      setEstado("ativo");
    } catch (e) {
      setMsg((e as Error).message);
      setEstado("erro");
    }
  }, [chavePublica]);

  const caixa = "mt-8 rounded-[24px] bg-surface p-5 shadow-[var(--shadow)]";

  if (estado === "verificando") return <div className={caixa + " h-[132px] animate-pulse"} aria-busy="true" />;

  if (estado === "ativo")
    return (
      <div className={caixa} role="status">
        <p className="flex items-center gap-3 text-[21px] font-semibold text-brand-ink-soft"><CheckCircle2 className="size-8 shrink-0 text-brand" /> Tudo pronto</p>
        <p className="mt-2 text-[18px] leading-snug text-label-2">Na hora marcada, este celular vai tocar. É só tocar na notificação para atender.</p>
      </div>
    );

  if (estado === "instalar-iphone")
    return (
      <div className={caixa}>
        <p className="text-[21px] font-semibold">Falta um passo no iPhone</p>
        <ol className="mt-3 flex flex-col gap-3 text-[18px] leading-snug text-label-2">
          <li>1. Toque no botão <Share className="inline size-5 align-[-3px] text-brand" /> <b className="text-label">Compartilhar</b>, embaixo da tela.</li>
          <li>2. Escolha <b className="text-label">Adicionar à Tela de Início</b>.</li>
          <li>3. Abra o ícone <b className="text-label">Clara</b> que apareceu e toque em ativar.</li>
        </ol>
      </div>
    );

  if (estado === "sem-suporte")
    return (
      <div className={caixa}>
        <p className="text-[19px] leading-snug text-label-2">Este navegador não consegue receber a ligação. Abra o link no <b className="text-label">Chrome</b> (Android) ou no <b className="text-label">Safari</b> (iPhone). Enquanto isso, dá para falar com a Clara pelo botão abaixo.</p>
      </div>
    );

  if (estado === "negado")
    return (
      <div className={caixa}>
        <p className="flex items-center gap-3 text-[20px] font-semibold text-warn"><ShieldAlert className="size-7 shrink-0" /> Notificações bloqueadas</p>
        <p className="mt-2 text-[18px] leading-snug text-label-2">Para a Clara conseguir ligar, libere as notificações deste site nas configurações do celular e abra esta tela de novo.</p>
      </div>
    );

  return (
    <div className={caixa}>
      <p className="text-[19px] leading-snug text-label-2">Toque no botão e depois em <b className="text-label">Permitir</b>. É assim que a Clara consegue ligar para você.</p>
      {msg && <p role="alert" className="mt-3 text-[17px] text-danger">{msg}</p>}
      <button onClick={ativar} disabled={estado === "ativando"} className="mt-4 flex h-[64px] w-full items-center justify-center gap-3 rounded-full bg-label text-[20px] font-semibold text-bg active:scale-[0.98] disabled:opacity-60">
        <BellRing className="size-6" /> {estado === "ativando" ? "Ativando…" : "Ativar as ligações"}
      </button>
    </div>
  );
}
