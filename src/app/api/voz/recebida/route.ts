import { admin } from "@/lib/auth/session";
import { limitar } from "@/lib/security/ratelimit";
import { abrir } from "@/lib/voz/conversa";
import { falarEDesligar, lerAvisoTwilio, semMais, twiml, e164 } from "@/lib/voz/twilio";

export const dynamic = "force-dynamic";

/**
 * Alguém ligou para o número da Clara. Ela só conversa com as pessoas acompanhadas
 * (o número de quem liga tem de ser o telefone cadastrado pela família).
 */
export async function POST(req: Request) {
  const { ok, p } = await lerAvisoTwilio(req);
  if (!ok) return new Response("Assinatura inválida.", { status: 403 });
  const de = e164(p.From);
  const dono = de ? await admin.donoPorTelefone(semMais(de)) : null;
  if (!dono || !limitar("recebida:" + dono, 10, 60 * 60 * 1000).ok) {
    return twiml(falarEDesligar("Olá! Este é o número da Clara, do Tododia. Ele só atende as pessoas acompanhadas cadastradas pela família. Até logo!"));
  }
  const sid = /^CA[0-9a-f]{32}$/.test(p.CallSid ?? "") ? p.CallSid : null;
  const v = await admin.criarVoz(dono, { tipo: "recebida", call_sid: sid, status: "em_curso" });
  try {
    return twiml(await abrir(v, p));
  } catch (e) {
    console.error("[voz recebida]", (e as Error).message);
    return twiml(falarEDesligar("Desculpe, não consegui atender agora. Eu ligo para a senhora mais tarde. Um beijo!"));
  }
}
