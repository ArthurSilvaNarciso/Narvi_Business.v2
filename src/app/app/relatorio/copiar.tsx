"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopiarRelatorio({ texto }: { texto: string }) {
  const [ok, setOk] = useState<null | boolean>(null);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(texto);
            setOk(true);
          } catch {
            setOk(false);
          }
        }}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-surface text-[16px] font-semibold text-brand shadow-[var(--shadow)]"
      >
        {ok ? <Check className="size-5" /> : <Copy className="size-5" />}
        {ok ? "Relatório copiado" : "Copiar relatório para o médico"}
      </button>
      {ok === false && <textarea readOnly value={texto} className="h-48 w-full rounded-[14px] border border-sep bg-surface p-3 text-[14px]" aria-label="Relatório para copiar" />}
    </div>
  );
}
