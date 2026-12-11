export type Nivel = "ok" | "warn" | "urg";
export type Plano = "essencial" | "familia" | "cuidado";

export interface Usuario {
  id: string;
  email: string;
}

export interface Perfil {
  id: string;
  nome: string;
  whatsapp: string;
}

export interface Idoso {
  id: string;
  nome: string;
  apelido: string;
  idade: number | null;
  cidade: string;
  telefone: string;
  horario: string; // HH:MM
  horario2?: string | null; // segunda ligação (plano Cuidado+)
  canal?: "app" | "telefone"; // como a Clara chega: app no celular dela ou ligação telefônica
  gostos: string;
  consentimento_idoso: boolean;
  consentimento_em: string | null;
}

export interface Remedio {
  id: string;
  nome: string;
  horario: string; // HH:MM
}

export interface Contato {
  id: string;
  nome: string;
  parentesco: string;
  whatsapp: string;
  ordem: number;
  recebe_whatsapp: boolean;
}

export interface Fala {
  quem: "clara" | "idoso";
  texto: string;
}

export interface Ligacao {
  id: string;
  inicio: string; // ISO
  duracao_seg: number;
  status: "atendida" | "nao_atendeu";
  nivel: Nivel;
  humor: string;
  remedio: string;
  resumo: string;
  motivo: string;
  transcricao: Fala[];
  teste: boolean;
}

export interface Consentimento {
  id: string;
  tipo: "termos" | "privacidade" | "dados_saude" | "whatsapp" | "consentimento_idoso" | "aceite_idoso";
  versao: string;
  aceito: boolean;
  criado_em: string;
}

export interface Assinatura {
  plano: Plano;
  status: "teste" | "pendente" | "ativa" | "pausada" | "cancelada";
  mp_preapproval_id: string | null;
  teste_ate: string | null;
  atualizado_em: string;
}

export interface Mensagem {
  id: string;
  canal: "whatsapp";
  destino: string;
  conteudo: string;
  status: "enviada" | "simulada" | "erro";
  criado_em: string;
}

export const PLANOS: Record<Plano, { nome: string; preco: number; resumo: string; itens: string[] }> = {
  essencial: {
    nome: "Essencial",
    preco: 99,
    resumo: "Ligação de segunda a sexta",
    itens: ["Ligação de segunda a sexta", "Lembrete do 1º remédio do dia", "Resumo no app; WhatsApp só para alertas", "Alerta se não atender e botão de ajuda"],
  },
  familia: {
    nome: "Família",
    preco: 149,
    resumo: "Ligação diária e resumo todo dia",
    itens: ["Ligação todos os dias", "Lembrete de todos os remédios", "Resumo diário no WhatsApp para até 3 contatos", "Alerta na hora para dor, queda ou confusão"],
  },
  cuidado: {
    nome: "Cuidado+",
    preco: 199,
    resumo: "Duas ligações por dia e relatório para o médico",
    itens: ["Ligação de manhã e à noite", "Relatório de 30 dias para levar ao médico", "Tudo do plano Família"],
  },
};

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** Celular do idoso ativado por link: recebe a ligação diária como notificação. */
export interface Aparelho {
  id: string;
  nome: string;
  push: PushSub | null;
  aceite_em?: string | null; // a própria pessoa concordou no celular dela
  criado_em: string;
  ativado_em: string | null;
  visto_em: string | null;
}

/** Controle das tentativas de ligação de um dia. */
export interface Chamada {
  dia: string; // AAAA-MM-DD (Brasília)
  turno: 1 | 2;
  tentativas: number;
  ultima_em: string | null;
  atendida: boolean;
  aviso_enviado: boolean;
}

/** Remédio do dia: lembrado pela notificação, confirmado ou pulado pelo idoso. */
export interface Tomada {
  dia: string;
  horario: string; // HH:MM
  nome: string;
  status: "lembrado" | "tomou" | "pulou";
  atualizado_em: string;
}

/** Pedido ao atendimento: dúvida, cancelamento, arrependimento (7 dias) ou direito LGPD. */
export interface Atendimento {
  id: string;
  protocolo: string;
  tipo: "duvida" | "cancelamento" | "arrependimento" | "lgpd" | "problema";
  mensagem: string;
  status: "aberto" | "respondido" | "fechado";
  resposta: string | null;
  criado_em: string;
}

/** Familiar que acompanha pelo link (irmão, neto...), sem criar conta. */
export interface Familiar {
  id: string;
  nome: string;
  push: PushSub | null;
  criado_em: string;
  visto_em: string | null;
}

/** Recado curto da família, mostrado e lido em voz alta no celular da pessoa acompanhada. */
export interface Recado {
  id: string;
  autor: string;
  texto: string;
  criado_em: string;
  lido_em: string | null;
  /** resposta de um toque da pessoa acompanhada */
  resposta?: string | null;
  respondido_em?: string | null;
}

/** O que a Clara sabe sobre a pessoa: aprendeu nas conversas ou a família contou. */
export type TipoMemoria = "gosto" | "pessoa" | "rotina" | "saude" | "acompanhar";
export interface Memoria {
  id: string;
  tipo: TipoMemoria;
  texto: string;
  /** só em "acompanhar": o que a Clara pesquisa para ela (ex.: ofertas do sacolão em Volta Redonda) */
  busca: string | null;
  fonte: "ligacao" | "familia";
  criado_em: string;
}

/** Novidade pesquisada na internet para contar na ligação, sempre com a fonte. */
export interface Novidade {
  id: string;
  memoria_id: string | null;
  texto: string;
  fonte_nome: string;
  fonte_url: string;
  ligar: boolean;
  criado_em: string;
  contada_em: string | null;
}

/** Ligação telefônica em andamento (estado guardado no servidor entre uma fala e outra). */
export type TipoVoz = "diaria" | "lembrete" | "novidade" | "recebida" | "teste";
export interface LigacaoVoz {
  id: string;
  owner_id: string;
  call_sid: string | null;
  tipo: TipoVoz;
  turno: 1 | 2 | null;
  remedio_nome: string | null;
  remedio_horario: string | null;
  novidade_id: string | null;
  etapa: "aceite" | "conversa";
  falas: Fala[];
  silencios: number;
  turnos_fala: number;
  status: "discando" | "simulada" | "em_curso" | "encerrada" | "sem_resposta" | "falhou";
  duracao_seg: number | null;
  criado_em: string;
  atendida_em: string | null;
  encerrada_em: string | null;
  ligacao_id: string | null;
}
