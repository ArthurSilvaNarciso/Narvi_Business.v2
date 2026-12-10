import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { idAleatorio } from "@/lib/security/crypto";
import type { Assinatura, Consentimento, Contato, Idoso, Ligacao, Mensagem, Perfil, Remedio } from "@/lib/types";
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
}
interface Db { users: DemoUser[]; contas: Record<string, Conta>; segredo: string }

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
};
