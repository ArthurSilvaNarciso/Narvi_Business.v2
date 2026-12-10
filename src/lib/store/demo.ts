import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { idAleatorio } from "@/lib/security/crypto";
import type { Aparelho, Assinatura, Chamada, PushSub, Tomada, Consentimento, Contato, Idoso, Ligacao, Mensagem, Perfil, Remedio } from "@/lib/types";
import type { AdminStore, Store } from "./types";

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
}
interface Db { users: DemoUser[]; contas: Record<string, Conta>; segredo: string; config?: Record<string, string> }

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

const semToken = (a: Aparelho & { token_hash: string }): Aparelho => ({ id: a.id, nome: a.nome, push: a.push, criado_em: a.criado_em, ativado_em: a.ativado_em, visto_em: a.visto_em });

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
    async salvarIdoso(i) { const c = conta(); c.idoso = { id: c.idoso?.id ?? crypto.randomUUID(), ...i }; gravar(); return c.idoso; },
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
      if (a) return { id: a.id, owner_id, nome: a.nome };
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
    return Object.entries(carregar().contas).filter(([, c]) => (c.aparelhos ?? []).some((a) => a.push)).map(([id]) => id);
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
  async config(chave) { return carregar().config?.[chave] ?? null; },
  async definirConfig(chave, valor) { const db = carregar(); db.config = { ...(db.config ?? {}), [chave]: valor }; gravar(); },
};
