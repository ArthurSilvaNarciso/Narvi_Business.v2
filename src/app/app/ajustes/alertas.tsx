"use client";

import { useEffect, useState } from "react";
import { enviarInscricao, inscrever, registroAtual, suportePush } from "@/lib/push/cliente";

type Estado = "verificando" | "sem-suporte" | "instalar-iphone" | "desligado" | "ocupado" | "negado" | "ativo";

/** Interruptor "Alertas neste celular": a família recebe os avisos da Clara como notificação, grátis. */
export function AlertasNesteCelular({ chavePublica, endpoint = "/api/familia/push" }: { chavePublica: string; endpoint?: string }) {
  const [estado, setEstado] = useState<Estado>("verificando");
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      const sup = suportePush();
      if (sup !== "ok") return setEstado(sup);
      try {
        const { sub } = await registroAtual();
        if (Notification.permission === "denied") return setEstado("negado");
        if (sub && Notification.permission === "granted") {
          await enviarInscricao(endpoint, sub).catch(() => {});
          return setEstado("ativo");
        }
        setEstado("desligado");
      } catch {
        setEstado("sem-suporte");
      }
    })();
  }, [endpoint]);

  async function alternar() {
    setErro("");
    const antes = estado;
    setEstado("ocupado");
    try {
      if (antes === "ativo") {
        const { sub } = await registroAtual();
        if (sub) {
          await fetch(endpoint, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
          await sub.unsubscribe().catch(() => {});
        }
        return setEstado("desligado");
      }
      const { perm, sub } = await inscrever(chavePublica);
      if (!sub) return setEstado(perm === "denied" ? "negado" : "desligado");
      await enviarInscricao(endpoint, sub);
      setEstado("ativo");
    } catch (e) {
      setErro((e as Error).message);
      setEstado(antes);
    }
  }

  const detalhe = {
    verificando: "Verificando…",
    "sem-suporte": "Este navegador não recebe notificações. Use o WhatsApp.",
    "instalar-iphone": "No iPhone: Compartilhar → Adicionar à Tela de Início, e abra pelo ícone.",
    desligado: "Receba alertas, resumos e pedidos de ajuda aqui, de graça.",
    ocupado: "Um instante…",
    negado: "Notificações bloqueadas nas configurações do navegador.",
    ativo: "Ligado. Alertas, resumos e pedidos de ajuda chegam aqui.",
  }[estado];
  const podeAlternar = estado === "ativo" || estado === "desligado" || estado === "ocupado";

  return (
    <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
      <div className="flex-1">
        <p className="text-[16px]">Alertas neste celular</p>
        <p className="mt-0.5 text-[14px] text-label-2">{detalhe}</p>
        {erro && <p role="alert" className="mt-1 text-[14px] text-danger">{erro}</p>}
      </div>
      {podeAlternar && (
        <button
          role="switch"
          aria-checked={estado === "ativo"}
          aria-label="Alertas neste celular"
          disabled={estado === "ocupado"}
          onClick={alternar}
          className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition ${estado === "ativo" ? "bg-brand" : "bg-surface-2"} disabled:opacity-60`}
        >
          <span className={`absolute top-[2px] size-[27px] rounded-full bg-white shadow transition-all ${estado === "ativo" ? "left-[22px]" : "left-[2px]"}`} />
        </button>
      )}
    </div>
  );
}
