import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { idAleatorio, novoProtocolo } from "@/lib/security/crypto";
import { PLANOS } from "@/lib/types";
import type { LigacaoVoz, Memoria, Novidade, Aparelho, Assinatura, Atendimento, Chamada, Familiar, PushSub, Recado, Tomada, Consentimento, Contato, Idoso, Ligacao, Mensagem, Perfil, Remedio } from "@/lib/types";
import type { AdminStore, PainelResumo, Store } from "./types";

/**
 * Modo demonstração: dados em memória, gravados em .data/demo.json quando possível.
 * Mesmo contrato do Supabase, com isolamento por usuário.
 */
export interface DemoUser { id: string; email: string; salt: string; hash: string; criado_em: string }
interface Conta {
  perfil: Perfil | null;
  idoso: Idoso | null;
  remedios: Remedio[];
  contatos: Contato[];
  ligacoes: Ligacao[];
  consentimentos: (Consentimento & { ip_hash: string })[];
  assinatura: Assinatura | null;
  mensagens: Mensagem[];
  auditoria: { acao: string; detalhe: Record<string, unknown>; criado_em: string }[];
  aparelhos?: (Aparelho & { token_hash: string })[];
  chamadas?: Chamada[];
  tomadas?: Tomada[];
  familiaPush?: { id: string; push: PushSub }[];
  atendimentos?: (Atendimento & { email: string | null })[];
  familiares?: (Familiar & { token_hash: string })[];
  recados?: Recado[];
  memorias?: Memoria[];
  novidades?: Novidade[];
  voz?: LigacaoVoz[];
}
interface Db { users: DemoUser[]; contas: Record<string, Conta>; segredo: string; config?: Record<string, string>; acessos?: { evento: string; owner_id: string | null; ip: string; criado_em: string }[] }

const ARQ = process.env.DEMO_DATA_FILE ?? (process.env.VERCEL ? "/tmp/tododia-demo.json" : path.join(process.cwd(), ".data", "demo.json"));
const g = globalThis as unknown as { __tododiaDemo?: Db };

function carregar(): Db {
  if (g.__tododiaDemo) return g.__tododiaDemo;
  let db: Db = { users: [], contas: {}, segredo: idAleatorio() + idAleatorio() };
  try {
    if (existsSync(ARQ)) db = JSON.parse(readFileSync(ARQ, "utf8"));
  } catch {
    /* arquivo corrompido: começa do zero */
  }
  g.__tododiaDemo = db;
  return db;
}
function gravar() {
  try {
    mkdirSync(path.dirname(ARQ), { recursive: true });
    writeFileSync(ARQ, JSON.stringify(g.__tododiaDemo));
  } catch {
    /* ambiente só-leitura (ex.: serverless): fica só em memória */
  }
}
export const demoDb = {
  segredo: () => carregar().segredo,
  usuarioPorEmail: (email: string) => carregar().users.find((u) => u.email === email) ?? null,
  usuarioPorId: (id: string) => carregar().users.find((u) => u.id === id) ?? null,
  criarUsuario(u: Omit<DemoUser, "id" | "criado_em">, meta: { nome: string; whatsapp: string }) {
    const db = carregar();
    const id = crypto.randomUUID();
    db.users.push({ ...u, id, criado_em: new Date().toISOString() });
    const teste = new Date(Date.now() + 7 * 864e5).toISOString();
    db.contas[id] = {
      perfil: { id, nome: meta.nome, whatsapp: meta.whatsapp },
      idoso: null, remedios: [], contatos: [], ligacoes: [], consentimentos: [], mensagens: [], auditoria: [],
      assinatura: { plano: "familia", status: "teste", mp_preapproval_id: null, teste_ate: teste, atualizado_em: new Date().toISOString() },
    };
    gravar();
    return id;
  },
  trocarSenha(id: string, salt: string, hash: string) {
    const u = carregar().users.find((x) => x.id === id);
    if (u) { u.salt = salt; u.hash = hash; gravar(); }
  },
};

const semToken = (a: Aparelho & { token_hash: string }): Aparelho => ({ id: a.id, nome: a.nome, push: a.push, criado_em: a.criado_em, ativado_em: a.ativado_em, visto_em: a.visto_em, aceite_em: a.aceite_em ?? null });

export function demoStore(uid: string): Store {
  const conta = () => {
    const c = carregar().contas[uid];
    if (!c) throw new Error("conta inexistente");
    return c;
  };
  const agora = () => new Date().toISOString();
  return {
    async perfil() { return conta().perfil; },
    async salvarPerfil(p) { conta().perfil = { id: uid, ...p }; gravar(); },
    async idoso() { return conta().idoso; },
    async salvarIdoso(i) { const c = conta(); c.idoso = { id: c.idoso?.id ?? crypto.randomUUID(), canal: c.idoso?.canal ?? "app", ...i }; gravar(); return c.idoso; },
    async remedios() { return [...conta().remedios].sort((a, b) => a.horario.localeCompare(b.horario)); },
    async salvarRemedios(r) { conta().remedios = r.map((x) => ({ id: crypto.randomUUID(), ...x })); gravar(); },
    async contatos() { return [...conta().contatos].sort((a, b) => a.ordem - b.ordem); },
    async salvarContatos(cs) { conta().contatos = cs.map((x) => ({ id: crypto.randomUUID(), ...x })); gravar(); },
    async ligacoes(limite = 60) { return [...conta().ligacoes].sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, limite); },
    async ligacao(id) { return conta().ligacoes.find((l) => l.id === id) ?? null; },
    async novaLigacao(l) { const n = { id: crypto.randomUUID(), ...l }; conta().ligacoes.push(n); gravar(); return n; },
    async consentimentos() { return [...conta().consentimentos].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).map((c) => ({ id: c.id, tipo: c.tipo, versao: c.versao, aceito: c.aceito, criado_em: c.criado_em })); },
    async registrarConsentimento(c, ipHash) { conta().consentimentos.push({ ...c, id: crypto.randomUUID(), criado_em: agora(), ip_hash: ipHash }); gravar(); },
    async assinatura() { return conta().assinatura; },
    async mensagens(limite = 30) { return [...conta().mensagens].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, limite); },
    async registrarMensagem(m) { conta().mensagens.push({ ...m, id: crypto.randomUUID(), criado_em: agora() }); gravar(); },
    async auditar(acao, detalhe = {}) { conta().auditoria.push({ acao, detalhe, criado_em: agora() }); gravar(); },
    async aparelhos() { return (conta().aparelhos ?? []).map(semToken); },
    async criarAparelho(nome, tokenHash) {
      const c = conta();
      const a = { id: crypto.randomUUID(), nome, token_hash: tokenHash, push: null, criado_em: agora(), ativado_em: null, visto_em: null };
      c.aparelhos = [...(c.aparelhos ?? []), a];
      gravar();
      return semToken(a);
    },
    async removerAparelho(id) { const c = conta(); c.aparelhos = (c.aparelhos ?? []).filter((a) => a.id !== id); gravar(); },
    async chamadas(dia) { return (conta().chamadas ?? []).filter((c) => c.dia === dia); },
    async tomadas(dia) { return (conta().tomadas ?? []).filter((t) => t.dia === dia).sort((a, b) => a.horario.localeCompare(b.horario)); },
    async tomadasPeriodo(desde, ate) { return (conta().tomadas ?? []).filter((t) => t.dia >= desde && t.dia <= ate); },
    async pushesFamilia() { return conta().familiaPush ?? []; },
    async salvarPushFamilia(push) {
      const c = conta();
      c.familiaPush = [...(c.familiaPush ?? []).filter((x) => x.push.endpoint !== push.endpoint), { id: crypto.randomUUID(), push }];
      gravar();
    },
    async removerPushFamilia(endpoint) { const c = conta(); c.familiaPush = (c.familiaPush ?? []).filter((x) => x.push.endpoint !== endpoint); gravar(); },
    async atendimentos() { return [...(conta().atendimentos ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).map(({ email: _e, ...a }) => a); },
    async familiares() { return (conta().familiares ?? []).map(({ token_hash: _t, ...f }) => f); },
    async criarFamiliar(nome, tokenHash) {
      const c = conta();
      const f = { id: crypto.randomUUID(), nome, token_hash: tokenHash, push: null, criado_em: agora(), visto_em: null };
      c.familiares = [...(c.familiares ?? []), f];
      gravar();
      const { token_hash: _t, ...pub } = f;
      return pub;
    },
    async removerFamiliar(id) { const c = conta(); c.familiares = (c.familiares ?? []).filter((f) => f.id !== id); gravar(); },
    async recados(limite = 20) { return [...(conta().recados ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, limite); },
    async criarRecado(autor, texto) {
      const c = conta();
      const r: Recado = { id: crypto.randomUUID(), autor, texto, criado_em: agora(), lido_em: null, resposta: null, respondido_em: null };
      c.recados = [...(c.recados ?? []), r].slice(-200);
      gravar();
      return r;
    },
    async removerRecado(id) { const c = conta(); c.recados = (c.recados ?? []).filter((r) => r.id !== id); gravar(); },
    async marcarRecadoLido(id) { const r = (conta().recados ?? []).find((x) => x.id === id); if (r && !r.lido_em) { r.lido_em = agora(); gravar(); } },
    async responderRecado(id, resposta) {
      const r = (conta().recados ?? []).find((x) => x.id === id);
      if (!r || r.respondido_em) return null;
      r.resposta = resposta;
      r.respondido_em = agora();
      r.lido_em ??= r.respondido_em;
      gravar();
      return r;
    },
    async memorias() { return [...(conta().memorias ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)); },
    async criarMemoria(m) {
      const c = conta();
      const r: Memoria = { id: crypto.randomUUID(), tipo: m.tipo, texto: m.texto, busca: m.busca ?? null, fonte: m.fonte, criado_em: agora() };
      c.memorias = [...(c.memorias ?? []), r].slice(-200);
      gravar();
      return r;
    },
    async removerMemoria(id) { const c = conta(); c.memorias = (c.memorias ?? []).filter((m) => m.id !== id); c.novidades = (c.novidades ?? []).filter((n) => n.memoria_id !== id); gravar(); },
    async novidades(limite = 20) { return [...(conta().novidades ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, limite); },
    async criarNovidade(n) {
      const c = conta();
      const r: Novidade = { id: crypto.randomUUID(), ...n, criado_em: agora(), contada_em: null };
      c.novidades = [...(c.novidades ?? []), r].slice(-200);
      gravar();
      return r;
    },
    async marcarNovidadeContada(id) { const n = (conta().novidades ?? []).find((x) => x.id === id); if (n && !n.contada_em) { n.contada_em = agora(); gravar(); } },
    async definirCanal(canal) { const c = conta(); if (c.idoso) { c.idoso.canal = canal; gravar(); } },
    async ligacoesVoz(limite = 50) { return [...(conta().voz ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, limite); },
  };
}

export const demoAdmin: AdminStore = {
  async definirAssinatura(ownerId, a) {
    const c = carregar().contas[ownerId];
    if (!c?.assinatura) return;
    c.assinatura = { ...c.assinatura, ...a, atualizado_em: new Date().toISOString() };
    gravar();
  },
  async excluirUsuario(ownerId) {
    const db = carregar();
    db.users = db.users.filter((u) => u.id !== ownerId);
    delete db.contas[ownerId];
    gravar();
  },
  storeDoDono(ownerId) {
    return demoStore(ownerId);
  },
  async aparelhoPorToken(tokenHash) {
    for (const [owner_id, c] of Object.entries(carregar().contas)) {
      const a = (c.aparelhos ?? []).find((x) => x.token_hash === tokenHash);
      if (a) return { id: a.id, owner_id, nome: a.nome, aceite_em: a.aceite_em ?? null };
    }
    return null;
  },
  async atualizarAparelho(id, campos) {
    for (const c of Object.values(carregar().contas)) {
      const a = (c.aparelhos ?? []).find((x) => x.id === id);
      if (a) { Object.assign(a, campos); gravar(); return; }
    }
  },
  async donosComAparelho() {
    return Object.entries(carregar().contas).filter(([, c]) => (c.aparelhos ?? []).some((a) => a.push && a.aceite_em)).map(([id]) => id);
  },
  async salvarChamada(ownerId, ch) {
    const c = carregar().contas[ownerId];
    if (!c) return;
    c.chamadas = [...(c.chamadas ?? []).filter((x) => !(x.dia === ch.dia && x.turno === ch.turno)), ch].slice(-120);
    gravar();
  },
  async salvarTomada(ownerId, t) {
    const c = carregar().contas[ownerId];
    if (!c) return;
    const outras = (c.tomadas ?? []).filter((x) => !(x.dia === t.dia && x.horario === t.horario && x.nome === t.nome));
    c.tomadas = [...outras, { ...t, atualizado_em: new Date().toISOString() }].slice(-500);
    gravar();
  },
  async familiarPorToken(tokenHash) {
    for (const [owner_id, c] of Object.entries(carregar().contas)) {
      const f = (c.familiares ?? []).find((x) => x.token_hash === tokenHash);
      if (f) return { id: f.id, owner_id, nome: f.nome };
    }
    return null;
  },
  async atualizarFamiliar(id, campos) {
    for (const c of Object.values(carregar().contas)) {
      const f = (c.familiares ?? []).find((x) => x.id === id);
      if (f) { Object.assign(f, campos); gravar(); return; }
    }
  },
  async registrarAcesso(evento, ownerId, ip) {
    const db = carregar();
    db.acessos = [...(db.acessos ?? []), { evento, owner_id: ownerId, ip, criado_em: new Date().toISOString() }].slice(-2000);
    gravar();
  },
  async criarAtendimento(ownerId, a) {
    const novo = { id: crypto.randomUUID(), protocolo: novoProtocolo(), tipo: a.tipo, mensagem: a.mensagem, email: a.email ?? null, status: "aberto" as const, resposta: null, criado_em: new Date().toISOString() };
    const db = carregar();
    const alvo = ownerId && db.contas[ownerId] ? db.contas[ownerId] : null;
    if (alvo) alvo.atendimentos = [...(alvo.atendimentos ?? []), novo];
    else db.config = { ...(db.config ?? {}), ["atendimento:" + novo.id]: JSON.stringify(novo) };
    gravar();
    const { email: _e, ...pub } = novo;
    return pub;
  },
  async listarAtendimentos(status) {
    const db = carregar();
    const soltos = Object.entries(db.config ?? {}).filter(([k]) => k.startsWith("atendimento:")).map(([, v]) => JSON.parse(v));
    const todos = [...Object.values(db.contas).flatMap((c) => c.atendimentos ?? []), ...soltos];
    return todos.filter((a) => !status || a.status === status).sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 100);
  },
  async responderAtendimento(id, resposta) {
    const db = carregar();
    for (const c of Object.values(db.contas)) {
      const a = (c.atendimentos ?? []).find((x) => x.id === id);
      if (a) { a.resposta = resposta; a.status = "respondido"; gravar(); return; }
    }
    const k = "atendimento:" + id;
    if (db.config?.[k]) { const a = JSON.parse(db.config[k]); a.resposta = resposta; a.status = "respondido"; db.config[k] = JSON.stringify(a); gravar(); }
  },
  async painel(): Promise<PainelResumo> {
    const db = carregar();
    const desde = Date.now() - 7 * 864e5;
    const contas = Object.values(db.contas);
    const assinaturas = { teste: 0, pendente: 0, ativa: 0, pausada: 0, cancelada: 0 } as PainelResumo["assinaturas"];
    const planos = { essencial: 0, familia: 0, cuidado: 0 } as PainelResumo["planos"];
    let mrr = 0;
    for (const c of contas) if (c.assinatura) { assinaturas[c.assinatura.status]++; if (c.assinatura.status === "ativa") { planos[c.assinatura.plano]++; mrr += PLANOS[c.assinatura.plano].preco; } }
    const ligs = contas.flatMap((c) => c.ligacoes).filter((l) => !l.teste && Date.parse(l.inicio) >= desde);
    return {
      contas: db.users.length,
      comPessoa: contas.filter((c) => c.idoso).length,
      assinaturas, planos, mrr,
      celularesAtivos: contas.flatMap((c) => c.aparelhos ?? []).filter((a) => a.push).length,
      ligacoes7d: ligs.length,
      atendidas7d: ligs.filter((l) => l.status === "atendida").length,
      alertas7d: ligs.filter((l) => l.nivel !== "ok").length,
      atendimentosAbertos: (await demoAdmin.listarAtendimentos("aberto")).length,
    };
  },
  async config(chave) { return carregar().config?.[chave] ?? null; },
  async definirConfig(chave, valor) { const db = carregar(); db.config = { ...(db.config ?? {}), [chave]: valor }; gravar(); },
  async donosComTelefone() {
    return Object.entries(carregar().contas).filter(([, c]) => c.idoso?.canal === "telefone" && c.idoso.telefone).map(([id]) => id);
  },
  async donoPorTelefone(telefone) {
    const achados = Object.entries(carregar().contas).filter(([, c]) => c.idoso?.canal === "telefone" && c.idoso.telefone === telefone);
    return achados.length === 1 ? achados[0][0] : null;
  },
  async criarVoz(ownerId, v) {
    const c = carregar().contas[ownerId];
    const r: LigacaoVoz = {
      id: crypto.randomUUID(), owner_id: ownerId, call_sid: null, turno: null, remedio_nome: null, remedio_horario: null, novidade_id: null,
      etapa: "conversa", falas: [], silencios: 0, turnos_fala: 0, status: "discando", duracao_seg: null, criado_em: new Date().toISOString(),
      atendida_em: null, encerrada_em: null, ligacao_id: null, ...v,
    };
    c.voz = [...(c.voz ?? []), r].slice(-300);
    gravar();
    return r;
  },
  async voz(id) {
    for (const c of Object.values(carregar().contas)) { const v = (c.voz ?? []).find((x) => x.id === id); if (v) return { ...v, falas: [...v.falas] }; }
    return null;
  },
  async atualizarVoz(id, campos) {
    for (const c of Object.values(carregar().contas)) { const v = (c.voz ?? []).find((x) => x.id === id); if (v) { Object.assign(v, campos); gravar(); return; } }
  },
};
