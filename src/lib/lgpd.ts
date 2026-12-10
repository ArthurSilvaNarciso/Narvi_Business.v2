/** Versões dos documentos legais. Mude a versão sempre que o texto mudar: quem já tem conta aceita de novo. */
export const VERSAO_TERMOS = "2026-12";
export const VERSAO_PRIVACIDADE = "2026-12";
export const VERSAO_DADOS_SAUDE = "2026-12";

/**
 * Dados da empresa exigidos pelo Decreto 7.962/2013 (art. 2º) e pela LGPD (art. 41).
 * Preencha nas variáveis de ambiente da Vercel; enquanto vazios, as páginas mostram "a preencher".
 */
export function empresa() {
  const v = process.env;
  return {
    razao: v.EMPRESA_RAZAO_SOCIAL || "Narvi (razão social a preencher)",
    cnpj: v.EMPRESA_CNPJ || "",
    endereco: v.EMPRESA_ENDERECO || "",
    email: v.EMPRESA_EMAIL || "contato@narvi.com.br (a confirmar)",
    dpoNome: v.DPO_NOME || "Encarregado (DPO) a definir",
    dpoEmail: v.DPO_EMAIL || v.EMPRESA_EMAIL || "privacidade@narvi.com.br (a confirmar)",
  };
}

/** Empresas que processam dados em nome do Tododia (operadores, LGPD art. 5º, VII). */
export const OPERADORES = [
  { nome: "Supabase", faz: "Banco de dados e login", onde: "São Paulo (sa-east-1) ou EUA, conforme a configuração do projeto" },
  { nome: "Vercel", faz: "Hospedagem do app", onde: "EUA e rede global" },
  { nome: "Anthropic", faz: "IA que conversa e resume (Claude)", onde: "EUA" },
  { nome: "Meta (WhatsApp Business)", faz: "Envio de resumos e alertas", onde: "EUA e outros" },
  { nome: "Mercado Pago", faz: "Cobrança da assinatura", onde: "Brasil" },
  { nome: "Google, Apple e Mozilla", faz: "Entrega das notificações no celular", onde: "EUA" },
];

/** Por quanto tempo guardamos cada dado (LGPD art. 15 e 16; Marco Civil art. 15). */
export const RETENCAO = [
  { dado: "Conversa completa da ligação", prazo: "12 meses; depois fica só o resumo" },
  { dado: "Resumos, humor e alertas", prazo: "Enquanto a conta existir" },
  { dado: "Confirmações de remédio", prazo: "13 meses" },
  { dado: "Mensagens enviadas (registro)", prazo: "12 meses" },
  { dado: "Registros de acesso (data, hora e IP)", prazo: "6 meses, por exigência do Marco Civil da Internet" },
  { dado: "Consentimentos e aceites", prazo: "Enquanto a conta existir, para provar a autorização" },
  { dado: "Tudo da conta", prazo: "Apagado na hora quando você exclui a conta" },
];
