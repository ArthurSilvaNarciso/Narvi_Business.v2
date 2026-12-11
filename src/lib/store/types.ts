import type { LigacaoVoz, Memoria, Novidade, TipoMemoria, Aparelho, Assinatura, Atendimento, Chamada, Familiar, PushSub, Recado, Tomada, Consentimento, Contato, Idoso, Ligacao, Mensagem, Perfil, Remedio } from "@/lib/types";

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
  atendimentos(): Promise<Atendimento[]>;
  familiares(): Promise<Familiar[]>;
  criarFamiliar(nome: string, tokenHash: string): Promise<Familiar>;
  removerFamiliar(id: string): Promise<void>;
  recados(limite?: number): Promise<Recado[]>;
  criarRecado(autor: string, texto: string): Promise<Recado>;
  removerRecado(id: string): Promise<void>;
  /** só o celular da pessoa (cliente do servidor) consegue marcar como lido */
  marcarRecadoLido(id: string): Promise<void>;
  /** só o celular da pessoa: responde uma vez; devolve o recado respondido ou null */
  responderRecado(id: string, resposta: string): Promise<Recado | null>;
  memorias(): Promise<Memoria[]>;
  criarMemoria(m: { tipo: TipoMemoria; texto: string; busca?: string | null; fonte: Memoria["fonte"] }): Promise<Memoria>;
  removerMemoria(id: string): Promise<void>;
  novidades(limite?: number): Promise<Novidade[]>;
  /** só o servidor grava novidades (vêm da pesquisa) */
  criarNovidade(n: Omit<Novidade, "id" | "criado_em" | "contada_em">): Promise<Novidade>;
  marcarNovidadeContada(id: string): Promise<void>;
  definirCanal(canal: "app" | "telefone"): Promise<void>;
  ligacoesVoz(limite?: number): Promise<LigacaoVoz[]>;
}

/** Números do negócio para o painel da Narvi (sem dados de saúde). */
export interface PainelResumo {
  contas: number;
  comPessoa: number;
  assinaturas: Record<Assinatura["status"], number>;
  planos: Record<Assinatura["plano"], number>;
  mrr: number;
  celularesAtivos: number;
  ligacoes7d: number;
  atendidas7d: number;
  alertas7d: number;
  atendimentosAbertos: number;
}

/** Operações do servidor que não dependem de um usuário logado (webhooks, exclusão, agendador, painel). */
export interface AdminStore {
  definirAssinatura(ownerId: string, a: Partial<Assinatura>): Promise<void>;
  excluirUsuario(ownerId: string): Promise<void>;
  /** Acesso aos dados de uma família pelo servidor (agendador e celular do idoso). */
  storeDoDono(ownerId: string): Store;
  aparelhoPorToken(tokenHash: string): Promise<{ id: string; owner_id: string; nome: string; aceite_em: string | null } | null>;
  atualizarAparelho(id: string, campos: Partial<Pick<Aparelho, "push" | "ativado_em" | "visto_em" | "aceite_em">>): Promise<void>;
  familiarPorToken(tokenHash: string): Promise<{ id: string; owner_id: string; nome: string } | null>;
  atualizarFamiliar(id: string, campos: Partial<Pick<Familiar, "push" | "visto_em">>): Promise<void>;
  registrarAcesso(evento: string, ownerId: string | null, ip: string): Promise<void>;
  criarAtendimento(ownerId: string | null, a: { tipo: Atendimento["tipo"]; mensagem: string; email?: string | null }): Promise<Atendimento>;
  listarAtendimentos(status?: Atendimento["status"]): Promise<(Atendimento & { email: string | null })[]>;
  responderAtendimento(id: string, resposta: string): Promise<void>;
  painel(): Promise<PainelResumo>;
  /** Donos que têm pessoa cadastrada e ao menos um celular com notificação ativa. */
  donosComAparelho(): Promise<string[]>;
  salvarChamada(ownerId: string, c: Chamada): Promise<void>;
  salvarTomada(ownerId: string, t: Omit<Tomada, "atualizado_em">): Promise<void>;
  config(chave: string): Promise<string | null>;
  definirConfig(chave: string, valor: string): Promise<void>;
  /** Donos cuja pessoa recebe a Clara por ligação telefônica. */
  donosComTelefone(): Promise<string[]>;
  /** Quem é a pessoa acompanhada que está ligando (telefone no formato 55DDNNNNNNNN). */
  donoPorTelefone(telefone: string): Promise<string | null>;
  criarVoz(ownerId: string, v: Partial<Omit<LigacaoVoz, "id" | "owner_id">> & { tipo: LigacaoVoz["tipo"] }): Promise<LigacaoVoz>;
  voz(id: string): Promise<LigacaoVoz | null>;
  atualizarVoz(id: string, campos: Partial<Omit<LigacaoVoz, "id" | "owner_id">>): Promise<void>;
}
