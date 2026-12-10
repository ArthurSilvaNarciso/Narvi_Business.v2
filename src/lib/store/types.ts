import type { Assinatura, Consentimento, Contato, Idoso, Ligacao, Mensagem, Perfil, Remedio } from "@/lib/types";

/** Acesso a dados sempre restrito ao usuário logado. */
export interface Store {
  perfil(): Promise<Perfil | null>;
  salvarPerfil(p: Omit<Perfil, "id">): Promise<void>;
  idoso(): Promise<Idoso | null>;
  salvarIdoso(i: Omit<Idoso, "id">): Promise<Idoso>;
  remedios(): Promise<Remedio[]>;
  salvarRemedios(r: Omit<Remedio, "id">[]): Promise<void>;
  contatos(): Promise<Contato[]>;
  salvarContatos(c: Omit<Contato, "id">[]): Promise<void>;
  ligacoes(limite?: number): Promise<Ligacao[]>;
  ligacao(id: string): Promise<Ligacao | null>;
  novaLigacao(l: Omit<Ligacao, "id">): Promise<Ligacao>;
  consentimentos(): Promise<Consentimento[]>;
  registrarConsentimento(c: Omit<Consentimento, "id" | "criado_em">, ipHash: string): Promise<void>;
  assinatura(): Promise<Assinatura | null>;
  mensagens(limite?: number): Promise<Mensagem[]>;
  registrarMensagem(m: Omit<Mensagem, "id" | "criado_em">): Promise<void>;
  auditar(acao: string, detalhe?: Record<string, unknown>): Promise<void>;
}

/** Operações do servidor que não dependem de um usuário logado (webhooks, exclusão). */
export interface AdminStore {
  definirAssinatura(ownerId: string, a: Partial<Assinatura>): Promise<void>;
  excluirUsuario(ownerId: string): Promise<void>;
}
