import { admin } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { diaBR, diaSemanaBR, fmtHora, minutosAgoraBR } from "@/lib/datas";
import { env } from "@/lib/env";
import { erro, json } from "@/lib/http";
import { enviarWhatsApp } from "@/lib/integrations/whatsapp";
import { AGENDA, decidir, remediosDoPlano, remediosParaLembrar, turnosDoDia } from "@/lib/push/agenda";
import { avisarFamilia, tocarFamilia, toqueDaClara, toqueRemedio } from "@/lib/push/enviar";
import { safeEqual } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Chamado a cada 5 minutos pelo agendador do Supabase (pg_cron) ou pela Vercel Cron.
 * Toca no celular de quem chegou a hora; depois de 3 tentativas sem resposta, avisa a família.
 */
async function autorizado(req: Request) {
  const enviado = req.headers.get("x-cron") ?? req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!enviado) return false;
  const segredos = [env.cronSecret, await admin.config("cron_secret")].filter((x): x is string => Boolean(x && x.length >= 16));
  return segredos.some((s) => safeEqual(enviado, s));
}

async function rodar(req: Request) {
  if (!(await autorizado(req))) return erro("Não autorizado.", 401);
  const agora = new Date();
  const dia = diaBR(agora);
  const agoraMin = minutosAgoraBR(agora);
  const r = { verificados: 0, tocados: 0, avisados: 0, lembretes: 0, erros: 0 };

  for (const ownerId of await admin.donosComAparelho()) {
    r.verificados++;
    try {
      const st = admin.storeDoDono(ownerId);
      const [idoso, assinatura, aparelhos, chamadas, ligacoes, remedios, tomadas] = await Promise.all([st.idoso(), st.assinatura(), st.aparelhos(), st.chamadas(dia), st.ligacoes(20), st.remedios(), st.tomadas(dia)]);
      if (!idoso || !assinatura) continue;
      const vigente = assinatura.status === "ativa" || (assinatura.status === "teste" && (!assinatura.teste_ate || Date.parse(assinatura.teste_ate) > agora.getTime()));
      if (!vigente) continue;
      const nome = nomeCurto(idoso);

      // lembretes de remédio (Essencial: só o primeiro do dia)
      for (const rem of remediosParaLembrar(remediosDoPlano(remedios, assinatura.plano), tomadas, agoraMin)) {
        const ok = await tocarFamilia(aparelhos, toqueRemedio(rem, dia));
        await admin.salvarTomada(ownerId, { dia, horario: rem.horario, nome: rem.nome, status: "lembrado" });
        if (ok) r.lembretes++;
      }

      // conversas reais de hoje, em minutos do dia (Brasília)
      const conversas = ligacoes
        .filter((l) => !l.teste && l.status === "atendida" && l.transcricao.length > 0 && diaBR(new Date(l.inicio)) === dia)
        .map((l) => minutosAgoraBR(new Date(l.inicio)));

      for (const t of turnosDoDia({ horario: idoso.horario, horario2: idoso.horario2, plano: assinatura.plano, diaSemana: diaSemanaBR(agora) })) {
        if (agoraMin > t.ateMin) continue;
        const chamada = chamadas.find((c) => c.turno === t.turno) ?? null;
        const atendeu = conversas.some((m) => m >= t.alvoMin - 30 && m <= t.ateMin);
        const d = decidir({ agora, agoraMin, alvoMin: t.alvoMin, chamada, atendeuHoje: atendeu });
        const hora = t.turno === 2 && idoso.horario2 ? idoso.horario2 : idoso.horario;

        if (d.acao === "tocar") {
          const ok = await tocarFamilia(aparelhos, toqueDaClara(nome));
          await admin.salvarChamada(ownerId, { dia, turno: t.turno, tentativas: (chamada?.tentativas ?? 0) + 1, ultima_em: agora.toISOString(), atendida: false, aviso_enviado: false });
          await st.auditar("chamada_tocou", { turno: t.turno, tentativa: (chamada?.tentativas ?? 0) + 1, aparelhos: ok });
          if (ok) r.tocados++;
        } else if (d.acao === "avisar") {
          const texto = `Tododia: ${nome} não atendeu a ligação da Clara das ${fmtHora(hora)} (${AGENDA.maxTentativas} tentativas). Vale ligar para conferir se está tudo bem.`;
          const consent = (await st.consentimentos()).find((c) => c.tipo === "whatsapp");
          if (!consent || consent.aceito) {
            for (const c of (await st.contatos()).filter((x) => x.recebe_whatsapp)) {
              const s = await enviarWhatsApp(c.whatsapp, texto);
              await st.registrarMensagem({ canal: "whatsapp", destino: c.whatsapp, conteudo: texto, status: s });
            }
          }
          await st.novaLigacao({
            inicio: agora.toISOString(), duracao_seg: 0, status: "nao_atendeu", nivel: "warn", humor: "—", remedio: "não falou",
            resumo: `${nome} não atendeu as ${AGENDA.maxTentativas} tentativas da ligação das ${fmtHora(hora)}. A família foi avisada.`, motivo: "Não atendeu a ligação", transcricao: [], teste: false,
          });
          await admin.salvarChamada(ownerId, { dia, turno: t.turno, tentativas: chamada?.tentativas ?? AGENDA.maxTentativas, ultima_em: chamada?.ultima_em ?? null, atendida: false, aviso_enviado: true });
          await avisarFamilia(st, { titulo: `${nome} não atendeu a Clara`, corpo: `Foram ${AGENDA.maxTentativas} tentativas na ligação das ${fmtHora(hora)}. Vale ligar para conferir.`, url: "/app", tag: "nao-atendeu", insistente: true });
          await st.auditar("chamada_sem_resposta", { turno: t.turno });
          r.avisados++;
        }
      }
    } catch (e) {
      r.erros++;
      console.error("[cron]", (e as Error).message);
    }
  }
  return json({ ok: true, ...r });
}

export const POST = rodar;
export const GET = rodar; // a Vercel Cron usa GET
