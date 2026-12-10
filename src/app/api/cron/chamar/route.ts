import { admin } from "@/lib/auth/session";
import { nomeCurto } from "@/lib/clara/engine";
import { diaBR, diaSemanaBR, fmtHora, minutosAgoraBR } from "@/lib/datas";
import { env } from "@/lib/env";
import { erro, json } from "@/lib/http";
import { enviarWhatsApp } from "@/lib/integrations/whatsapp";
import { AGENDA, decidir, remediosDoPlano, remediosParaLembrar, turnosDoDia } from "@/lib/push/agenda";
import { avisarFamilia, tocarFamilia, toqueDaClara, toqueRemedio } from "@/lib/push/enviar";
import { minutos } from "@/lib/push/agenda";
import { mode } from "@/lib/env";
import { lerNovidadeIA, podeLigarNovidade, promptNovidade } from "@/lib/clara/novidades";
import { claudeComBusca } from "@/lib/integrations/anthropic";
import { ligarPara } from "@/lib/voz/ligar";
import { e164 } from "@/lib/voz/twilio";
import type { Store } from "@/lib/store/types";
import type { Assinatura, Idoso } from "@/lib/types";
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
  const r = { verificados: 0, tocados: 0, ligacoes: 0, avisados: 0, lembretes: 0, pesquisas: 0, novidades: 0, erros: 0 };
  const donos = [...new Set([...(await admin.donosComAparelho()), ...(await admin.donosComTelefone())])];

  for (const ownerId of donos) {
    r.verificados++;
    try {
      const st = admin.storeDoDono(ownerId);
      const [idoso, assinatura, aparelhos, chamadas, ligacoes, remedios, tomadas] = await Promise.all([st.idoso(), st.assinatura(), st.aparelhos(), st.chamadas(dia), st.ligacoes(20), st.remedios(), st.tomadas(dia)]);
      if (!idoso || !assinatura) continue;
      const vigente = assinatura.status === "ativa" || (assinatura.status === "teste" && (!assinatura.teste_ate || Date.parse(assinatura.teste_ate) > agora.getTime()));
      if (!vigente) continue;
      const nome = nomeCurto(idoso);
      // pelo telefone: só se a operadora estiver configurada e a pessoa não tiver dito "não" na primeira ligação
      const aceites = (await st.consentimentos()).filter((c) => c.tipo === "aceite_idoso");
      const recusou = aceites.length > 0 && !aceites.some((c) => c.aceito);
      const porTelefone = mode.telefone && idoso.canal === "telefone" && Boolean(e164(idoso.telefone)) && !recusou;
      const turnosHoje = turnosDoDia({ horario: idoso.horario, horario2: idoso.horario2, plano: assinatura.plano, diaSemana: diaSemanaBR(agora) });

      // lembretes de remédio (Essencial: só o primeiro do dia)
      for (const rem of remediosParaLembrar(remediosDoPlano(remedios, assinatura.plano), tomadas, agoraMin)) {
        let ok = false;
        if (porTelefone) {
          // perto da ligação do dia, a própria conversa pergunta do remédio: não liga duas vezes
          const pertoDaLigacao = turnosHoje.some((t) => Math.abs(minutos(rem.horario) - t.alvoMin) <= 45);
          if (!pertoDaLigacao) ok = (await ligarPara(ownerId, idoso.telefone, { tipo: "lembrete", remedio_nome: rem.nome, remedio_horario: rem.horario })).ok;
        } else ok = (await tocarFamilia(aparelhos, toqueRemedio(rem, dia))) > 0;
        await admin.salvarTomada(ownerId, { dia, horario: rem.horario, nome: rem.nome, status: "lembrado" });
        if (ok) r.lembretes++;
      }

      // conversas reais de hoje, em minutos do dia (Brasília)
      const conversas = ligacoes
        .filter((l) => !l.teste && l.status === "atendida" && l.transcricao.length > 0 && diaBR(new Date(l.inicio)) === dia)
        .map((l) => minutosAgoraBR(new Date(l.inicio)));

      for (const t of turnosHoje) {
        if (agoraMin > t.ateMin) continue;
        const chamada = chamadas.find((c) => c.turno === t.turno) ?? null;
        const atendeu = conversas.some((m) => m >= t.alvoMin - 30 && m <= t.ateMin);
        const d = decidir({ agora, agoraMin, alvoMin: t.alvoMin, chamada, atendeuHoje: atendeu });
        const hora = t.turno === 2 && idoso.horario2 ? idoso.horario2 : idoso.horario;

        if (d.acao === "tocar") {
          const ok = porTelefone ? (await ligarPara(ownerId, idoso.telefone, { tipo: "diaria", turno: t.turno })).ok : await tocarFamilia(aparelhos, toqueDaClara(nome));
          if (ok && porTelefone) r.ligacoes++;
          await admin.salvarChamada(ownerId, { dia, turno: t.turno, tentativas: (chamada?.tentativas ?? 0) + 1, ultima_em: agora.toISOString(), atendida: false, aviso_enviado: false });
          await st.auditar("chamada_tocou", { turno: t.turno, tentativa: (chamada?.tentativas ?? 0) + 1, canal: porTelefone ? "telefone" : "app", ok });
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

      // novidades: pesquisa uma vez por dia o que ela gosta de acompanhar e, se valer, liga para contar
      await novidades({ ownerId, st, idoso, assinatura, agora, dia, agoraMin, porTelefone, r });
    } catch (e) {
      r.erros++;
      console.error("[cron]", (e as Error).message);
    }
  }
  return json({ ok: true, ...r });
}

const MAX_PESQUISAS_POR_RODADA = 3; // cada rodada tem 60 s; quem ficar para trás é pesquisado na próxima

async function novidades(p: { ownerId: string; st: Store; idoso: Idoso; assinatura: Assinatura; agora: Date; dia: string; agoraMin: number; porTelefone: boolean; r: Record<string, number> }) {
  const { ownerId, st, idoso, assinatura, dia, agoraMin, r } = p;
  if (assinatura.plano === "essencial") return; // novidades fazem parte dos planos Família e Cuidado+
  if (mode.anthropic && agoraMin >= 6 * 60 && r.pesquisas < MAX_PESQUISAS_POR_RODADA && (await admin.config("pesquisa:" + ownerId)) !== dia) {
    await admin.definirConfig("pesquisa:" + ownerId, dia);
    const acompanhar = (await st.memorias()).filter((m) => m.tipo === "acompanhar" && m.busca);
    // até 2 interesses por dia, revezando
    const giro = acompanhar.length ? Number(dia.replace(/\D/g, "")) % acompanhar.length : 0;
    for (const m of [...acompanhar.slice(giro), ...acompanhar.slice(0, giro)].slice(0, 2)) {
      r.pesquisas++;
      const res = await claudeComBusca(
        promptNovidade({ nome: nomeCurto(idoso), idade: idoso.idade, cidade: idoso.cidade, hoje: new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) }),
        `Pesquise: ${m.busca}`,
        { cidade: idoso.cidade || undefined },
      );
      const n = res ? lerNovidadeIA(res.texto) : null;
      const fonte = res?.fontes[0];
      // sem fonte, não conta nada: nada de inventar oferta
      if (n && fonte) {
        await st.criarNovidade({ memoria_id: m.id, texto: n.texto, fonte_nome: n.fonte_nome, fonte_url: fonte.url, ligar: n.ligar });
        await st.auditar("novidade_encontrada", { memoria: m.id });
        r.novidades++;
      }
    }
  }
  if (!p.porTelefone) return;
  const nov = (await st.novidades(10)).find((n) => n.ligar && !n.contada_em && diaBR(new Date(n.criado_em)) === dia);
  if (!nov) return;
  const jaLigou = (await st.ligacoesVoz(30)).some((v) => v.tipo === "novidade" && diaBR(new Date(v.criado_em)) === dia);
  const pode = podeLigarNovidade({ agoraMin, horarioMin: minutos(idoso.horario), horario2Min: assinatura.plano === "cuidado" && idoso.horario2 ? minutos(idoso.horario2) : null, jaLigouHoje: jaLigou });
  if (pode && (await ligarPara(ownerId, idoso.telefone, { tipo: "novidade", novidade_id: nov.id })).ok) r.ligacoes++;
}

export const POST = rodar;
export const GET = rodar; // a Vercel Cron usa GET
