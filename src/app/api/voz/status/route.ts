import { admin } from "@/lib/auth/session";
import { fechar } from "@/lib/voz/conversa";
import { lerAvisoTwilio } from "@/lib/voz/twilio";

export const dynamic = "force-dynamic";

/** Fim da ligação (atendida ou não). Se a pessoa desligou no meio, o resumo é feito com o que deu tempo de conversar. */
export async function POST(req: Request) {
  const { ok, p } = await lerAvisoTwilio(req);
  if (!ok) return new Response("Assinatura inválida.", { status: 403 });
  const v = await admin.voz(new URL(req.url).searchParams.get("v") ?? "");
  if (!v) return new Response(null, { status: 204 });
  const st = p.CallStatus ?? "";
  try {
    if (["no-answer", "busy", "failed", "canceled"].includes(st) && ["discando", "simulada"].includes(v.status)) {
      await admin.atualizarVoz(v.id, { status: st === "failed" ? "falhou" : "sem_resposta", call_sid: v.call_sid ?? p.CallSid ?? null });
    } else if (st === "completed") {
      const duracao = Number(p.CallDuration);
      if (v.status === "em_curso") await fechar(v, Number.isFinite(duracao) ? duracao : undefined);
      else if (v.status === "discando" || v.status === "simulada") await admin.atualizarVoz(v.id, { status: "sem_resposta" });
      if (Number.isFinite(duracao)) await admin.atualizarVoz(v.id, { duracao_seg: duracao });
    }
  } catch (e) {
    console.error("[voz status]", (e as Error).message);
  }
  return new Response(null, { status: 204 });
}
