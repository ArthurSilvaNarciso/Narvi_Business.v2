import { aparelhoAtual } from "@/lib/auth/aparelho";
import { nomeCurto } from "@/lib/clara/engine";
import { horaBR } from "@/lib/datas";
import { erro, json, mesmaOrigem } from "@/lib/http";
import { enviarWhatsApp } from "@/lib/integrations/whatsapp";
import { avisarFamilia } from "@/lib/push/enviar";
import { limitar } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** Botão "Preciso de ajuda": avisa toda a família na hora (WhatsApp + notificação no celular). */
export async function POST(req: Request) {
  try {
    if (!mesmaOrigem(req)) return erro("Origem não permitida.", 403);
    const a = await aparelhoAtual();
    if (!a) return erro("Este celular não está ativado.", 401);
    if (!limitar("ajuda:" + a.aparelhoId, 3, 10 * 60 * 1000).ok) return erro("Sua família já foi avisada. Se for grave, ligue 192.", 429);
    const st = a.store;
    const [idoso, contatos] = await Promise.all([st.idoso(), st.contatos()]);
    const nome = idoso ? nomeCurto(idoso) : "A pessoa que você acompanha";
    const agora = new Date();
    const texto = `URGENTE: ${nome} apertou o botão "Preciso de ajuda" no app da Clara às ${horaBR(agora)}. Ligue agora para ver o que aconteceu. Se não conseguir falar e achar grave, ligue 192.`;

    // pedido de ajuda vai para todos os contatos, mesmo quem não recebe o resumo diário
    const envios: string[] = [];
    for (const c of contatos) {
      const s = await enviarWhatsApp(c.whatsapp, texto);
      await st.registrarMensagem({ canal: "whatsapp", destino: c.whatsapp, conteudo: texto, status: s });
      envios.push(s);
    }
    const celulares = await avisarFamilia(st, { titulo: `${nome} pediu ajuda`, corpo: `Apertou o botão de ajuda às ${horaBR(agora)}. Ligue agora.`, url: "/app", tag: "ajuda", insistente: true });
    await st.novaLigacao({
      inicio: agora.toISOString(), duracao_seg: 0, status: "atendida", nivel: "urg", humor: "—", remedio: "não falou",
      resumo: `${nome} apertou o botão "Preciso de ajuda" no celular. A família foi avisada.`, motivo: "Pedido de ajuda pelo botão", transcricao: [], teste: false,
    });
    await st.auditar("pedido_ajuda", { whatsapp: envios.length, celulares });
    return json({ ok: true, familia: contatos[0]?.nome ?? "sua família", avisados: envios.length + celulares });
  } catch (e) {
    console.error(e);
    return erro("Não foi possível avisar agora. Ligue para sua família ou para o 192.", 500);
  }
}
