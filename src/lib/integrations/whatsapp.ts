import "server-only";
import { env, mode } from "@/lib/env";

/**
 * WhatsApp Cloud API (Meta).
 * Mensagens iniciadas pela empresa fora da janela de 24h exigem modelo aprovado (WHATSAPP_TEMPLATE_RESUMO).
 * Sem token configurado, a mensagem é só registrada como "simulada".
 */
export async function enviarWhatsApp(para: string, texto: string): Promise<"enviada" | "simulada" | "erro"> {
  if (!mode.whatsapp) return "simulada";
  const corpo = env.waTemplate
    ? {
        messaging_product: "whatsapp", to: para, type: "template",
        template: { name: env.waTemplate, language: { code: "pt_BR" }, components: [{ type: "body", parameters: [{ type: "text", text: texto.slice(0, 1000) }] }] },
      }
    : { messaging_product: "whatsapp", to: para, type: "text", text: { body: texto, preview_url: false } };
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${env.waPhoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.waToken}`, "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    if (!r.ok) console.error("[whatsapp]", r.status, (await r.text()).slice(0, 200));
    return r.ok ? "enviada" : "erro";
  } catch {
    return "erro";
  }
}
