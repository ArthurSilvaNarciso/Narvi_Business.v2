import { isDemo, mode } from "@/lib/env";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Para monitoramento: diz quais integrações estão ligadas (sem expor chaves). */
export function GET() {
  return json({ ok: true, modo: isDemo ? "demonstracao" : "producao", integracoes: mode });
}
