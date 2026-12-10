import "server-only";
import { admin } from "@/lib/auth/session";
import { encerrarLigacao } from "@/lib/clara/encerrar";
import { falaRoteiro, fmtHora, nomeCurto, perceber, promptClara } from "@/lib/clara/engine";
import { memoriaParaPrompt } from "@/lib/clara/memoria";
import { diaBR, minutosAgoraBR } from "@/lib/datas";
import { env } from "@/lib/env";
import { claude } from "@/lib/integrations/anthropic";
import { VERSAO_DADOS_SAUDE } from "@/lib/lgpd";
import { avisarFamilia } from "@/lib/push/enviar";
import { sha256Hex } from "@/lib/security/crypto";
import type { Store } from "@/lib/store/types";
import type { Fala, LigacaoVoz, Novidade } from "@/lib/types";
import { falarEDesligar, falarEOuvir } from "./twilio";
import { entendeAceite, fimPorTempo } from "./regras";

/**
 * A conversa por telefone, um turno de cada vez.
 * O estado fica em ligacoes_voz; cada aviso da Twilio traz o que a pessoa disse e recebe a próxima fala.
 */

const MAX_TURNOS = 24; // ~10 minutos de conversa
const acao = (v: LigacaoVoz) => `${env.appUrl}/api/voz/turno?v=${v.id}`;

async function contexto(store: Store) {
  const [idoso, remedios, contatos, recados, memorias, novidades, consent] = await Promise.all([
    store.idoso(), store.remedios(), store.contatos(), store.recados(5), store.memorias(), store.novidades(10), store.consentimentos(),
  ]);
  const aceites = consent.filter((c) => c.tipo === "aceite_idoso");
  return {
    idoso, remedios, contatos, memorias,
    recados: recados.filter((r) => !r.lido_em && Date.now() - Date.parse(r.criado_em) < 864e5).reverse(),
    novidades: novidades.filter((n) => !n.contada_em && Date.now() - Date.parse(n.criado_em) < 5 * 864e5),
    aceitou: aceites.some((c) => c.aceito),
  };
}
type Ctx = Awaited<ReturnType<typeof contexto>>;

function dicas(c: Ctx) {
  return [...c.remedios.map((r) => r.nome.split(" ")[0]), ...c.contatos.map((x) => x.nome), "Clara", "sim", "não", "já tomei"];
}

function instrucoesTelefone(c: Ctx, v: LigacaoVoz, novidade: Novidade | null) {
  const nome = nomeCurto(c.idoso!);
  const partes = [
    "IMPORTANTE: esta é uma ligação TELEFÔNICA. A pessoa só ouve sua voz. Frases curtas (até 25 palavras), uma pergunta por vez, sem números longos.",
    "Isto é um papo, não um questionário: se ela puxar outro assunto ou fizer perguntas, converse com interesse e carinho. Se perguntar algo de hoje que você não sabe (preço, jogo, tempo), diga que vai procurar e conta na próxima ligação.",
  ];
  if (c.memorias.length) partes.push(`O que você já sabe sobre ${nome} (use com naturalidade, sem listar e sem repetir tudo): ${memoriaParaPrompt(c.memorias)}.`);
  const novs = novidade ? [novidade] : c.novidades.slice(0, 2);
  if (novs.length) partes.push(`Novidades que você pesquisou para ela, para contar quando couber, sempre dizendo de onde tirou (ex.: "vi no site do..."): ${novs.map((n) => `"${n.texto}" (fonte: ${n.fonte_nome})`).join("; ")}. Não acrescente preços nem datas que não estejam aqui.`);
  if (v.tipo === "lembrete") partes.push(`Esta é uma ligação CURTA, só para lembrar do remédio ${v.remedio_nome} das ${fmtHora(v.remedio_horario ?? "")}. Cumprimente, diga que é a Clara e pergunte se já tomou. Se ela quiser conversar, converse um pouco; se não, despeça-se rápido. Não faça o roteiro diário.`);
  if (v.tipo === "novidade" && novidade) partes.push(`Você ligou só para contar esta novidade: "${novidade.texto}" (fonte: ${novidade.fonte_nome}). Cumprimente, diga que lembrou dela, conte citando a fonte, pergunte o que ela acha e converse se ela quiser.`);
  if (v.tipo === "recebida") partes.push(`Foi ${nome} quem ligou para você. Atenda com alegria ("Oi, ${nome}! Que bom que a senhora ligou!"), pergunte como está e converse sobre o que ela quiser. Se for uma emergência, siga as regras de segurança.`);
  return partes.join("\n");
}

/** Roteiro sem IA para cada tipo de ligação. */
function roteiro(c: Ctx, v: LigacaoVoz, falas: Fala[], novidade: Novidade | null): string {
  const i = c.idoso!;
  const nome = nomeCurto(i);
  const fam = c.contatos[0]?.nome ?? "sua família";
  const doIdoso = falas.filter((f) => f.quem === "idoso").length;
  const p = perceber(falas);
  if (p.nivel === "urg" && !falas.some((f) => f.quem === "clara" && f.texto.includes("192"))) {
    return `Fiquei preocupada, ${nome}. Se estiver machucada ou com dor forte, ligue 192 ou chame um vizinho agora. Vou avisar ${fam} neste momento.`;
  }
  if (v.tipo === "lembrete") {
    if (doIdoso === 0) return `Oi, ${nome}! É a Clara. Só passando para lembrar do ${v.remedio_nome} das ${fmtHora(v.remedio_horario ?? "")}. A senhora já tomou?`;
    if (p.remedio === "tomou") return `Muito bem, assim que eu gosto! Era só isso. Um beijo e até mais! [FIM]`;
    return `Então tome agora, como o médico receitou, tá? Vou deixar ${fam} sabendo. Um beijo! [FIM]`;
  }
  if (v.tipo === "novidade" && novidade) {
    if (doIdoso === 0) return `Oi, ${nome}! É a Clara. Lembrei da senhora: ${novidade.texto} Vi isso em ${novidade.fonte_nome}. O que a senhora acha?`;
    return `Que bom falar com a senhora! Amanhã eu ligo no horário de sempre, tá? Um beijo! [FIM]`;
  }
  if (v.tipo === "recebida" && doIdoso === 0 && falas.length === 0) return `Oi, ${nome}! Que bom que a senhora ligou! Aqui é a Clara. Como a senhora está?`;
  const agoraMin = minutosAgoraBR();
  const texto = falaRoteiro(i, c.remedios, c.contatos, falas, agoraMin, c.recados);
  // novidade pesquisada entra antes da despedida
  const nov = c.novidades[0];
  if (nov && texto.includes("[FIM]") && !falas.some((f) => f.texto.includes(nov.texto.slice(0, 30)))) return `Ah, e antes de desligar: ${nov.texto} Vi em ${nov.fonte_nome}. Quer saber mais alguma coisa?`;
  return texto;
}

async function proximaFala(c: Ctx, v: LigacaoVoz, falas: Fala[], novidade: Novidade | null): Promise<{ texto: string; fim: boolean }> {
  const i = c.idoso!;
  const msgs = [
    { role: "user" as const, content: v.tipo === "recebida" ? "(Ela ligou para você e você atendeu. Diga sua primeira fala.)" : "(A ligação foi atendida. Diga sua primeira fala.)" },
    ...falas.map((f) => ({ role: f.quem === "clara" ? ("assistant" as const) : ("user" as const), content: f.texto })),
  ];
  const alternadas = msgs.reduce<typeof msgs>((acc, m) => {
    const ult = acc[acc.length - 1];
    if (ult && ult.role === m.role) ult.content += "\n" + m.content;
    else acc.push({ ...m });
    return acc;
  }, []);
  if (alternadas[alternadas.length - 1].role !== "user") alternadas.push({ role: "user", content: "(silêncio)" });
  const sistema = promptClara(i, c.remedios, c.contatos, new Date(), c.recados) + "\n" + instrucoesTelefone(c, v, novidade);
  const ia = await claude(sistema, alternadas, 160);
  const bruto = (ia ?? roteiro(c, v, falas, novidade)).replace(/[*_#`]/g, "").slice(0, 420);
  return { texto: bruto.replace("[FIM]", "").trim(), fim: bruto.includes("[FIM]") };
}

async function novidadeDa(store: Store, v: LigacaoVoz) {
  if (!v.novidade_id) return null;
  return (await store.novidades(20)).find((n) => n.id === v.novidade_id) ?? null;
}

/** A pessoa atendeu (ou ligou): primeira fala. Na primeira ligação de todas, pede o "sim" dela (LGPD). */
export async function abrir(v: LigacaoVoz, params: Record<string, string>): Promise<string> {
  const store = admin.storeDoDono(v.owner_id);
  const c = await contexto(store);
  if (!c.idoso) return falarEDesligar("Olá! Aqui é a Clara, do Tododia. Até logo!");
  const agora = new Date().toISOString();
  const nome = nomeCurto(c.idoso);
  const fam = c.contatos[0]?.nome ?? "a sua família";
  if (!c.aceitou) {
    const texto = `Oi, ${nome}! Aqui é a Clara, uma assistente virtual. ${fam} me pediu para ligar para a senhora todo dia, para conversar, lembrar dos remédios e contar para ${fam} como a senhora está. Posso ligar todo dia? Pode dizer sim ou não.`;
    await admin.atualizarVoz(v.id, { status: "em_curso", atendida_em: agora, etapa: "aceite", call_sid: v.call_sid ?? params.CallSid ?? null, falas: [{ quem: "clara", texto }] });
    return falarEOuvir(texto, acao(v), ["sim", "não", "pode", "claro"]);
  }
  const novidade = await novidadeDa(store, v);
  const { texto, fim } = await proximaFala(c, v, [], novidade);
  await admin.atualizarVoz(v.id, { status: "em_curso", atendida_em: agora, etapa: "conversa", call_sid: v.call_sid ?? params.CallSid ?? null, falas: [{ quem: "clara", texto }] });
  return fim ? falarEDesligar(texto) : falarEOuvir(texto, acao(v), dicas(c));
}

/** Chegou a resposta da pessoa: devolve a próxima fala (ou encerra). */
export async function continuar(v: LigacaoVoz, disse: string): Promise<string> {
  const store = admin.storeDoDono(v.owner_id);
  const c = await contexto(store);
  if (!c.idoso) return falarEDesligar("Até logo!");
  const nome = nomeCurto(c.idoso);
  const fam = c.contatos[0]?.nome ?? "a sua família";
  const falas: Fala[] = [...v.falas];
  const fala = disse.trim().slice(0, 600);

  // silêncio: chama de novo; na segunda vez, desliga com carinho
  if (!fala) {
    const silencios = v.silencios + 1;
    if (silencios >= 2) {
      const texto = "Acho que a ligação está ruim. Vou desligar agora e depois eu ligo de novo, tá bom? Um beijo!";
      falas.push({ quem: "clara", texto });
      await admin.atualizarVoz(v.id, { falas, silencios });
      await fechar({ ...v, falas, silencios });
      return falarEDesligar(texto);
    }
    const texto = `Alô, ${nome}? A senhora está me ouvindo?`;
    await admin.atualizarVoz(v.id, { silencios });
    return falarEOuvir(texto, acao(v), dicas(c));
  }
  falas.push({ quem: "idoso", texto: fala });

  if (v.etapa === "aceite") {
    const r = entendeAceite(fala);
    const ipHash = sha256Hex("voz:" + v.owner_id);
    if (r === "sim") {
      await store.registrarConsentimento({ tipo: "aceite_idoso", versao: VERSAO_DADOS_SAUDE, aceito: true }, ipHash);
      await store.auditar("aceite_idoso_voz", { aceito: true });
      const c2 = { ...c, aceitou: true };
      const { texto: prox, fim } = await proximaFala(c2, { ...v, etapa: "conversa" }, [], await novidadeDa(store, v));
      // ela já ouviu a apresentação: tira o "Aqui é a Clara..." repetido
      const texto = `Que bom! ${prox.replace(/^[^!?.]*[!?.]\s*Aqui é a Clara[^.?!]*[.?!]\s*/, "")}`;
      falas.push({ quem: "clara", texto });
      await admin.atualizarVoz(v.id, { etapa: "conversa", falas, silencios: 0, turnos_fala: v.turnos_fala + 1 });
      return fim ? falarEDesligar(texto) : falarEOuvir(texto, acao(v), dicas(c));
    }
    if (r === "nao") {
      await store.registrarConsentimento({ tipo: "aceite_idoso", versao: VERSAO_DADOS_SAUDE, aceito: false }, ipHash);
      await store.definirCanal("app");
      await store.auditar("aceite_idoso_voz", { aceito: false });
      await avisarFamilia(store, { titulo: `${nome} preferiu não receber as ligações`, corpo: `A Clara perguntou na primeira ligação e ${nome} disse que não. As ligações foram pausadas.`, url: "/app/ajustes/telefone", tag: "aceite" });
      const texto = `Tudo bem, ${nome}. Não vou mais ligar. Vou avisar ${fam}. Fique bem!`;
      falas.push({ quem: "clara", texto });
      await admin.atualizarVoz(v.id, { falas, status: "encerrada", encerrada_em: new Date().toISOString() });
      return falarEDesligar(texto);
    }
    // não entendeu: pergunta mais uma vez, depois desiste sem ligar mais
    if (falas.filter((f) => f.quem === "idoso").length >= 2) {
      const texto = `Sem problema. ${fam} conversa com a senhora sobre isso. Até logo!`;
      falas.push({ quem: "clara", texto });
      await admin.atualizarVoz(v.id, { falas, status: "encerrada", encerrada_em: new Date().toISOString() });
      return falarEDesligar(texto);
    }
    const texto = "Desculpe, não entendi. Posso ligar para a senhora todo dia? É só dizer sim ou não.";
    falas.push({ quem: "clara", texto });
    await admin.atualizarVoz(v.id, { falas });
    return falarEOuvir(texto, acao(v), ["sim", "não"]);
  }

  // conversa
  const turnos = v.turnos_fala + 1;
  const longa = turnos >= MAX_TURNOS || fimPorTempo(v.atendida_em, new Date());
  const { texto, fim } = longa
    ? { texto: `Foi ótimo conversar, ${nome}! Agora preciso desligar, mas amanhã eu ligo de novo. Um beijo!`, fim: true }
    : await proximaFala(c, v, falas, await novidadeDa(store, v));
  falas.push({ quem: "clara", texto });
  await admin.atualizarVoz(v.id, { falas, silencios: 0, turnos_fala: turnos });
  if (fim) {
    await fechar({ ...v, falas, turnos_fala: turnos });
    return falarEDesligar(texto);
  }
  return falarEOuvir(texto, acao(v), dicas(c));
}

/** Fim da ligação (despedida, silêncio, ou a pessoa desligou no meio): grava o resumo uma vez só. */
export async function fechar(v: LigacaoVoz, duracaoSeg?: number) {
  const atual = await admin.voz(v.id);
  if (!atual || atual.ligacao_id || atual.status === "encerrada") return;
  const falas = v.falas.length >= atual.falas.length ? v.falas : atual.falas;
  await admin.atualizarVoz(v.id, { status: "encerrada", encerrada_em: new Date().toISOString() });
  const store = admin.storeDoDono(v.owner_id);
  const falou = falas.some((f) => f.quem === "idoso");
  const duracao = duracaoSeg ?? (atual.atendida_em ? Math.round((Date.now() - Date.parse(atual.atendida_em)) / 1000) : 0);
  if (atual.tipo === "lembrete") {
    // lembrete: grava o remédio; só vira "ligação" no histórico se houver conversa de verdade ou alerta
    const p = perceber(falas);
    if (atual.remedio_nome && atual.remedio_horario && p.remedio === "tomou") {
      await admin.salvarTomada(v.owner_id, { dia: diaBR(new Date()), horario: atual.remedio_horario, nome: atual.remedio_nome, status: "tomou" });
    }
    if (p.nivel === "ok" && falas.filter((f) => f.quem === "idoso").length < 3) return;
  }
  if (!falou) return;
  const r = await encerrarLigacao({ store, ownerId: v.owner_id, real: true }, { falas, duracao_seg: Math.max(1, duracao), atendeu: true, canal: "telefone", novidadeId: atual.novidade_id, contaComoDiaria: !["lembrete", "novidade"].includes(atual.tipo) });
  if (r) await admin.atualizarVoz(v.id, { ligacao_id: r.ligacao.id, duracao_seg: duracao });
}
