import "server-only";
import { env, mode } from "@/lib/env";
import { safeEqual } from "@/lib/security/crypto";
import { assinaturaTwilio, e164 } from "./puro";

export { assinaturaTwilio, e164, semMais } from "./puro";

/**
 * Ligação telefônica de verdade pela Twilio (Programmable Voice).
 * A conversa é um vai e vem: a Twilio fala o texto da Clara (voz neural em pt-BR),
 * escuta a resposta (reconhecimento de fala) e manda para o nosso servidor, que devolve a próxima fala.
 */

/** Lê o aviso da Twilio e confere a assinatura. Usa o endereço público do app (atrás de proxy a URL interna muda). */
export async function lerAvisoTwilio(req: Request): Promise<{ ok: boolean; p: Record<string, string> }> {
  const p: Record<string, string> = {};
  try {
    const fd = await req.formData();
    for (const [k, v] of fd.entries()) if (typeof v === "string") p[k] = v.slice(0, 2000);
  } catch {
    return { ok: false, p };
  }
  const token = env.twilioToken;
  const sig = req.headers.get("x-twilio-signature") ?? "";
  if (!token || !sig) return { ok: false, p };
  const u = new URL(req.url);
  const url = env.appUrl + u.pathname + u.search;
  return { ok: safeEqual(sig, assinaturaTwilio(url, p, token)), p };
}

export const telefoneAtivo = () => mode.telefone;

/** Disca para a pessoa. A Twilio chama /api/voz/ligacao quando atender e /api/voz/status no fim. */
export async function discar(para: string, vozId: string): Promise<{ ok: true; sid: string | null; simulado: boolean } | { ok: false; erro: string }> {
  const to = e164(para);
  if (!to) return { ok: false, erro: "Telefone inválido." };
  if (!mode.telefone) return { ok: false, erro: "Ligação por telefone não configurada." };
  if (env.twilioSimular) return { ok: true, sid: null, simulado: true };
  const corpo = new URLSearchParams({
    To: to,
    From: env.twilioNumero,
    Url: `${env.appUrl}/api/voz/ligacao?v=${vozId}`,
    Method: "POST",
    StatusCallback: `${env.appUrl}/api/voz/status?v=${vozId}`,
    StatusCallbackMethod: "POST",
    Timeout: "30",
    // não conversa com a caixa postal: se for secretária eletrônica, desliga e conta como não atendida
    MachineDetection: "Enable",
  });
  corpo.append("StatusCallbackEvent", "completed");
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.twilioSid)}/Calls.json`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { authorization: "Basic " + Buffer.from(`${env.twilioSid}:${env.twilioToken}`).toString("base64"), "content-type": "application/x-www-form-urlencoded" },
      body: corpo,
    });
    clearTimeout(t);
    const j = (await r.json().catch(() => ({}))) as { sid?: string; message?: string };
    if (!r.ok || !j.sid) return { ok: false, erro: j.message?.slice(0, 200) ?? `Twilio ${r.status}` };
    return { ok: true, sid: j.sid, simulado: false };
  } catch (e) {
    return { ok: false, erro: (e as Error).message };
  }
}

// ---------- TwiML (o roteiro que a Twilio executa) ----------

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
const say = (texto: string) => `<Say voice="${xml(env.twilioVoz)}" language="pt-BR">${xml(texto)}</Say>`;

/** Fala e fica ouvindo a resposta; o que a pessoa disser vai para `acao`. `dicas` ajudam a entender nomes (remédios, família). */
export function falarEOuvir(texto: string, acao: string, dicas: string[] = []) {
  const hints = dicas.map((d) => d.replace(/[,"<>&]/g, " ").trim()).filter(Boolean).slice(0, 30).join(", ");
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Gather input="speech" language="pt-BR" speechTimeout="auto" timeout="7" actionOnEmptyResult="true" method="POST" action="${xml(acao)}"${hints ? ` hints="${xml(hints)}"` : ""}>${say(texto)}</Gather></Response>`;
}

export function falarEDesligar(texto: string) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${say(texto)}<Pause length="1"/><Hangup/></Response>`;
}

export const desligar = () => `<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>`;

export const twiml = (corpo: string, status = 200) => new Response(corpo, { status, headers: { "content-type": "text/xml; charset=utf-8", "cache-control": "no-store" } });
