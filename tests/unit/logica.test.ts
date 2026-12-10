import { describe, expect, it } from "vitest";
import { falaRoteiro, lerResumoIA, nivelMaisGrave, perceber, promptClara, resumoRoteiro, textoWhatsApp } from "@/lib/clara/engine";
import { confereSenha, hashSenha, hmacHex, verificaAssinaturaMP, verificaAssinaturaMeta } from "@/lib/security/crypto";
import { _resetLimites, limitar } from "@/lib/security/ratelimit";
import { cadastroSchema, contatosSchema, idosoSchema, remediosSchema, telefoneBR } from "@/lib/validation";
import type { Idoso } from "@/lib/types";

const idoso: Idoso = { id: "1", nome: "Lúcia Ferreira", apelido: "Dona Lúcia", idade: 78, cidade: "Volta Redonda", telefone: "", horario: "09:00", gostos: "novela, plantas", consentimento_idoso: true, consentimento_em: null };
const contatos = [{ id: "c", nome: "Marta", parentesco: "filha", whatsapp: "5524999990000", ordem: 1, recebe_whatsapp: true }];
const remedios = [{ id: "r", nome: "Losartana 50 mg", horario: "08:00" }];

describe("senhas", () => {
  it("cifra e confere", () => {
    const { salt, hash } = hashSenha("Abc12345");
    expect(confereSenha("Abc12345", salt, hash)).toBe(true);
    expect(confereSenha("abc12345", salt, hash)).toBe(false);
    expect(hash).not.toContain("Abc12345");
  });
});

describe("assinatura de webhooks", () => {
  it("Meta: aceita só o HMAC correto", () => {
    const corpo = '{"entry":[]}';
    const ok = "sha256=" + hmacHex("segredo", corpo);
    expect(verificaAssinaturaMeta("segredo", corpo, ok)).toBe(true);
    expect(verificaAssinaturaMeta("segredo", corpo + " ", ok)).toBe(false);
    expect(verificaAssinaturaMeta("", corpo, ok)).toBe(false);
    expect(verificaAssinaturaMeta("segredo", corpo, null)).toBe(false);
  });
  it("Mercado Pago: confere o manifesto id/request-id/ts", () => {
    const v1 = hmacHex("mp", "id:abc123;request-id:req-1;ts:1700;");
    expect(verificaAssinaturaMP("mp", `ts=1700,v1=${v1}`, "req-1", "ABC123")).toBe(true);
    expect(verificaAssinaturaMP("mp", `ts=1701,v1=${v1}`, "req-1", "abc123")).toBe(false);
    expect(verificaAssinaturaMP("mp", `ts=1700`, "req-1", "abc123")).toBe(false);
    expect(verificaAssinaturaMP("", `ts=1700,v1=${v1}`, "req-1", "abc123")).toBe(false);
  });
});

describe("limite de tentativas", () => {
  it("bloqueia depois do máximo e libera após a janela", () => {
    _resetLimites();
    for (let i = 0; i < 3; i++) expect(limitar("k", 3, 1000, 0).ok).toBe(true);
    expect(limitar("k", 3, 1000, 10).ok).toBe(false);
    expect(limitar("k", 3, 1000, 1001).ok).toBe(true);
  });
});

describe("validação", () => {
  it("normaliza telefone brasileiro", () => {
    expect(telefoneBR.parse("(24) 99876-5432")).toBe("5524998765432");
    expect(telefoneBR.parse("24 3342-1100")).toBe("552433421100");
    expect(telefoneBR.safeParse("123").success).toBe(false);
  });
  it("cadastro exige termos, e-mail válido e senha forte", () => {
    const base = { nome: "Marta", email: "M@X.COM", whatsapp: "24998765432", senha: "abc12345", termos: "on" };
    expect(cadastroSchema.parse(base).email).toBe("m@x.com");
    expect(cadastroSchema.safeParse({ ...base, termos: undefined }).success).toBe(false);
    expect(cadastroSchema.safeParse({ ...base, senha: "12345678" }).success).toBe(false);
    expect(cadastroSchema.safeParse({ ...base, email: "não-é-email" }).success).toBe(false);
  });
  it("remove caracteres de controle e limita tamanho", () => {
    const r = idosoSchema.parse({ nome: "Lú\u0000cia", apelido: "", idade: "", cidade: "", telefone: "", horario: "09:00", gostos: "" });
    expect(r.nome).toBe("Lúcia");
    expect(r.idade).toBeNull();
    expect(idosoSchema.safeParse({ nome: "x".repeat(61), apelido: "", idade: "", cidade: "", telefone: "", horario: "09:00", gostos: "" }).success).toBe(false);
    expect(idosoSchema.safeParse({ nome: "Ana", apelido: "", idade: "", cidade: "", telefone: "", horario: "25:00", gostos: "" }).success).toBe(false);
  });
  it("limites de listas", () => {
    expect(remediosSchema.safeParse(Array.from({ length: 13 }, () => ({ nome: "A", horario: "08:00" }))).success).toBe(false);
    expect(contatosSchema.safeParse([]).success).toBe(false);
  });
});

describe("regras da Clara", () => {
  it("detecta queda como urgente, mesmo com outras palavras", () => {
    expect(perceber([{ quem: "idoso", texto: "Estou bem, mas levei um tombo ontem" }]).nivel).toBe("urg");
    expect(perceber([{ quem: "idoso", texto: "Caí no banheiro" }]).nivel).toBe("urg");
  });
  it("dor e remédio esquecido viram atenção", () => {
    expect(perceber([{ quem: "idoso", texto: "o joelho está doendo" }]).nivel).toBe("warn");
    const p = perceber([{ quem: "idoso", texto: "esqueci de tomar" }]);
    expect(p.nivel).toBe("warn");
    expect(p.remedio).toBe("não tomou");
  });
  it("fala da Clara: pede 192 em sinal grave e não repete", () => {
    const f1 = falaRoteiro(idoso, remedios, contatos, [{ quem: "idoso", texto: "caí e não consigo levantar" }]);
    expect(f1).toContain("192");
    const f2 = falaRoteiro(idoso, remedios, contatos, [{ quem: "idoso", texto: "caí" }, { quem: "clara", texto: f1 }, { quem: "idoso", texto: "tá" }]);
    expect(f2).not.toContain("192");
  });
  it("roteiro termina com despedida", () => {
    let falas: { quem: "clara" | "idoso"; texto: string }[] = [];
    let ultima = "";
    for (let i = 0; i < 6; i++) {
      ultima = falaRoteiro(idoso, remedios, contatos, falas);
      falas = [...falas, { quem: "clara", texto: ultima.replace(" [FIM]", "") }, { quem: "idoso", texto: "sim" }];
    }
    expect(ultima).toContain("[FIM]");
  });
  it("prompt inclui regras de segurança e nunca de dose", () => {
    const p = promptClara(idoso, remedios, contatos);
    expect(p).toContain("192");
    expect(p).toContain("nunca indique, mude ou comente dose");
    expect(p).toContain("Losartana 50 mg às 8h00");
  });
  it("resumo da IA: só aceita o formato certo", () => {
    expect(lerResumoIA('lixo {"resumo":"ok","nivel":"ok","humor":"bem","remedio":"tomou"} fim')?.nivel).toBe("ok");
    expect(lerResumoIA('{"resumo":"x","nivel":"grave"}')).toBeNull();
    expect(lerResumoIA("sem json")).toBeNull();
    expect(lerResumoIA('{"resumo":"","nivel":"ok"}')).toBeNull();
  });
  it("a IA nunca rebaixa o alerta das regras", () => {
    expect(nivelMaisGrave("ok", "urg")).toBe("urg");
    expect(nivelMaisGrave("urg", "warn")).toBe("urg");
    expect(nivelMaisGrave("ok", "ok")).toBe("ok");
  });
  it("resumo por roteiro e texto do WhatsApp", () => {
    const r = resumoRoteiro(idoso, [{ quem: "idoso", texto: "Dormi bem, tomei o remédio" }], 180);
    expect(r.resumo).toContain("dormiu bem");
    expect(r.remedio).toBe("tomou");
    const t = textoWhatsApp("Dona Lúcia", { ...r, nivel: "urg", motivo: "Possível queda" }, 3, new Date(2026, 11, 10, 9, 5));
    expect(t).toContain("URGENTE");
    expect(t).toContain("192");
    expect(t.length).toBeLessThanOrEqual(1100);
  });
});

describe("Clara sem IA reage ao que ouviu", () => {
  it("comenta o sono e não pergunta remédio já tomado", () => {
    const f1 = falaRoteiro(idoso, remedios, contatos, [], 10 * 60);
    const f2 = falaRoteiro(idoso, remedios, contatos, [{ quem: "clara", texto: f1 }, { quem: "idoso", texto: "Dormi bem, graças a Deus" }], 10 * 60);
    expect(f2.startsWith("Que bom que a senhora dormiu bem!")).toBe(true);
    const falas = [{ quem: "clara" as const, texto: f1 }, { quem: "idoso" as const, texto: "Dormi bem e já tomei a losartana" }, { quem: "clara" as const, texto: f2 }, { quem: "idoso" as const, texto: "Estou bem" }];
    expect(falaRoteiro(idoso, remedios, contatos, falas, 10 * 60)).not.toContain("já tomou");
  });
  it("pergunta do remédio pelo horário", () => {
    const f1 = falaRoteiro(idoso, remedios, contatos, [], 10 * 60);
    const f2 = falaRoteiro(idoso, remedios, contatos, [{ quem: "clara", texto: f1 }, { quem: "idoso", texto: "bem" }], 10 * 60);
    const f3 = falaRoteiro(idoso, remedios, contatos, [{ quem: "clara", texto: f1 }, { quem: "idoso", texto: "bem" }, { quem: "clara", texto: f2 }, { quem: "idoso", texto: "tudo certo" }], 10 * 60);
    expect(f3).toContain("remédio das 8h, Losartana 50 mg");
  });
  it("lê o recado da família logo no começo, só uma vez", () => {
    const rec = [{ autor: "Marta", texto: "Te amo, mãe" }];
    const f1 = falaRoteiro(idoso, remedios, contatos, [], 10 * 60, rec);
    expect(f1).toContain('chegou um recado de Marta: "Te amo, mãe"');
    const f2 = falaRoteiro(idoso, remedios, contatos, [{ quem: "clara", texto: f1 }, { quem: "idoso", texto: "que bom" }], 10 * 60, rec);
    expect(f2).not.toContain("chegou um recado");
  });
});
