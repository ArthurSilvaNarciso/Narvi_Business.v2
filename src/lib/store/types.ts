import type { Aparelho, Assinatura, Chamada, PushSub, Tomada, Consentimento, Contato, Idoso, Ligacao, Mensagem, Perfil, Remedio } from "@/lib/types";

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
  aparelhos(): Promise<Aparelho[]>;
  criarAparelho(nome: string, tokenHash: string): Promise<Aparelho>;
  removerAparelho(id: string): Promise<void>;
  chamadas(dia: string): Promise<Chamada[]>;
  tomadas(dia: string): Promise<Tomada[]>;
  tomadasPeriodo(desde: string, ate: string): Promise<Tomada[]>;
  pushesFamilia(): Promise<{ id: string; push: PushSub }[]>;
  salvarPushFamilia(push: PushSub): Promise<void>;
  removerPushFamilia(endpoint: string): Promise<void>;
}

/** Operações do servidor que não dependem de um usuário logado (webhooks, exclusão). */
export interface AdminStore {
  definirAssinatura(ownerId: string, a: Partial<Assinatura>): Promise<void>;
  excluirUsuario(ownerId: string): Promise<void>;
  /** Acesso aos dados de uma família pelo servidor (agendador e celular do idoso). */
  storeDoDono(ownerId: string): Store;
  aparelhoPorToken(tokenHash: string): Promise<{ id: string; owner_id: string; nome: string } | null>;
  atualizarAparelho(id: string, campos: Partial<Pick<Aparelho, "push" | "ativado_em" | "visto_em">>): Promise<void>;
  /** Donos que têm pessoa cadastrada e ao menos um celular com notificação ativa. */
  donosComAparelho(): Promise<string[]>;
  salvarChamada(ownerId: string, c: Chamada): Promise<void>;
  salvarTomada(ownerId: string, t: Omit<Tomada, "atualizado_em">): Promise<void>;
  config(chave: string): Promise<string | null>;
  definirConfig(chave: string, valor: string): Promise<void>;
}
