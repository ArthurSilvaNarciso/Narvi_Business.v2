import { admin } from "@/lib/auth/session";
import { continuar } from "@/lib/voz/conversa";
import { desligar, falarEDesligar, lerAvisoTwilio, twiml } from "@/lib/voz/twilio";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** A Twilio manda o que a pessoa falou; respondemos com a próxima fala da Clara. */
export async function POST(req: Request) {
  const { ok, p } = await lerAvisoTwilio(req);
  if (!ok) return new Response("Assinatura inválida.", { status: 403 });
  const v = await admin.voz(new URL(req.url).searchParams.get("v") ?? "");
  if (!v || v.status !== "em_curso" || (v.call_sid && p.CallSid && v.call_sid !== p.CallSid)) return twiml(desligar());
  try {
    return twiml(await continuar(v, p.SpeechResult ?? ""));
  } catch (e) {
    console.error("[voz turno]", (e as Error).message);
    return twiml(falarEDesligar("Desculpe, a ligação ficou ruim. Eu ligo de novo mais tarde. Um beijo!"));
  }
}
