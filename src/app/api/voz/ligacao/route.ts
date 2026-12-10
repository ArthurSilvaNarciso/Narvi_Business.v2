import { admin } from "@/lib/auth/session";
import { abrir } from "@/lib/voz/conversa";
import { desligar, lerAvisoTwilio, twiml } from "@/lib/voz/twilio";

export const dynamic = "force-dynamic";

/** A Twilio avisa que a pessoa atendeu a ligação que a Clara fez. */
export async function POST(req: Request) {
  const { ok, p } = await lerAvisoTwilio(req);
  if (!ok) return new Response("Assinatura inválida.", { status: 403 });
  const v = await admin.voz(new URL(req.url).searchParams.get("v") ?? "");
  if (!v || v.status === "encerrada" || (v.call_sid && p.CallSid && v.call_sid !== p.CallSid)) return twiml(desligar());
  // caixa postal ou secretária eletrônica: não conversa, conta como não atendida
  if (/^(machine|fax)/.test(p.AnsweredBy ?? "")) {
    await admin.atualizarVoz(v.id, { status: "sem_resposta", call_sid: v.call_sid ?? p.CallSid ?? null });
    return twiml(desligar());
  }
  try {
    return twiml(await abrir(v, p));
  } catch (e) {
    console.error("[voz ligacao]", (e as Error).message);
    return twiml(desligar());
  }
}
