import { describe, expect, it } from "vitest";
import { extrairPorRegras, jaSabe, lerMemoriasIA } from "@/lib/clara/memoria";
import { lerNovidadeIA, podeLigarNovidade } from "@/lib/clara/novidades";
import { assinaturaTwilio, e164, telFmt } from "@/lib/voz/puro";
import { entendeAceite, fimPorTempo } from "@/lib/voz/regras";

describe("ligação por telefone", () => {
  it("assinatura da Twilio: não depende da ordem dos campos e muda se algo for alterado", () => {
    const url = "https://tododia.app/api/voz/turno?v=1";
    const a = assinaturaTwilio(url, { CallSid: "CA1", SpeechResult: "sim" }, "segredo");
    expect(assinaturaTwilio(url, { SpeechResult: "sim", CallSid: "CA1" }, "segredo")).toBe(a);
    expect(assinaturaTwilio(url, { CallSid: "CA1", SpeechResult: "não" }, "segredo")).not.toBe(a);
    expect(assinaturaTwilio(url + "2", { CallSid: "CA1", SpeechResult: "sim" }, "segredo")).not.toBe(a);
    expect(assinaturaTwilio(url, { CallSid: "CA1", SpeechResult: "sim" }, "outro")).not.toBe(a);
  });
  it("telefone brasileiro em formato internacional (fixo e celular)", () => {
    expect(e164("(24) 99999-8888")).toBe("+5524999998888");
    expect(e164("2433421100")).toBe("+552433421100");
    expect(e164("5524999998888")).toBe("+5524999998888");
    expect(e164("+1 415 555 1212")).toBeNull();
    expect(e164("")).toBeNull();
    expect(telFmt("5524999998888")).toBe("(24) 99999-8888");
    expect(telFmt("+552430000000")).toBe("(24) 3000-0000");
  });
  it("entende o sim e o não da pessoa na primeira ligação", () => {
    expect(entendeAceite("Pode sim, minha filha")).toBe("sim");
    expect(entendeAceite("Claro!")).toBe("sim");
    expect(entendeAceite("Não tem problema, pode ligar")).toBe("sim");
    expect(entendeAceite("Não, obrigada")).toBe("nao");
    expect(entendeAceite("não pode não")).toBe("nao");
    expect(entendeAceite("Para de ligar")).toBe("nao");
    expect(entendeAceite("Quem é?")).toBe("?");
  });
  it("ligação longa demais: a Clara se despede depois de 12 minutos", () => {
    const agora = new Date("2026-12-10T12:00:00Z");
    expect(fimPorTempo(new Date(agora.getTime() - 13 * 60000).toISOString(), agora)).toBe(true);
    expect(fimPorTempo(new Date(agora.getTime() - 5 * 60000).toISOString(), agora)).toBe(false);
    expect(fimPorTempo(null, agora)).toBe(false);
  });
});

describe("memória da Clara", () => {
  it("aprende o gosto e marca para acompanhar o que dá para pesquisar (sacolão)", () => {
    const m = extrairPorRegras([{ quem: "idoso", texto: "Eu gosto muito do sacolão do bairro, sempre pego os melhores preços" }], "Volta Redonda");
    expect(m.find((x) => x.tipo === "gosto")?.texto).toBe("Gosta de sacolão do bairro");
    const ac = m.find((x) => x.tipo === "acompanhar");
    expect(ac?.busca).toContain("sacolão do bairro");
    expect(ac?.busca).toContain("Volta Redonda");
  });
  it("aprende pessoas queridas e o time", () => {
    const m = extrairPorRegras([{ quem: "idoso", texto: "Meu neto Pedrinho vem domingo. Eu adoro o Flamengo." }]);
    expect(m.some((x) => x.tipo === "pessoa" && x.texto === "Neto: Pedrinho")).toBe(true);
    expect(m.some((x) => x.tipo === "acompanhar" && /jogo/.test(x.busca ?? ""))).toBe(true);
  });
  it("não aprende o que a Clara falou, só a pessoa", () => {
    expect(extrairPorRegras([{ quem: "clara", texto: "Eu gosto muito de conversar" }])).toEqual([]);
  });
  it("não repete o que já sabe (sem acento e sem pontuação)", () => {
    expect(jaSabe([{ texto: "Gosta de sacolão do bairro" }], "gosta de sacolao do bairro!")).toBe(true);
    expect(jaSabe([{ texto: "Gosta de sacolão do bairro" }], "Gosta de novela")).toBe(false);
  });
  it("lê a resposta da IA e descarta o que estiver fora do formato", () => {
    const ok = lerMemoriasIA('{"memorias":[{"tipo":"acompanhar","texto":"Ofertas do sacolão","busca":"ofertas sacolão Volta Redonda"},{"tipo":"inventado","texto":"x"},{"tipo":"acompanhar","texto":"Sem busca"}]}');
    expect(ok).toEqual([{ tipo: "acompanhar", texto: "Ofertas do sacolão", busca: "ofertas sacolão Volta Redonda" }]);
    expect(lerMemoriasIA("sem json")).toEqual([]);
  });
});

describe("novidades pesquisadas", () => {
  it("só aceita novidade achada, com fala de verdade", () => {
    expect(lerNovidadeIA('{"achou":true,"fala":"O Sacolão Bom Preço está com tomate em oferta até amanhã.","fonte":"Sacolão Bom Preço","ligar":true}')).toEqual({ texto: "O Sacolão Bom Preço está com tomate em oferta até amanhã.", fonte_nome: "Sacolão Bom Preço", ligar: true });
    expect(lerNovidadeIA('{"achou":false}')).toBeNull();
    expect(lerNovidadeIA('{"achou":true,"fala":"oi"}')).toBeNull();
  });
  it("ligação extra só de dia, longe da ligação diária e uma por dia", () => {
    const base = { horarioMin: 9 * 60, horario2Min: null, jaLigouHoje: false };
    expect(podeLigarNovidade({ ...base, agoraMin: 14 * 60 })).toBe(true);
    expect(podeLigarNovidade({ ...base, agoraMin: 10 * 60 + 30 })).toBe(false); // perto das 9h
    expect(podeLigarNovidade({ ...base, agoraMin: 21 * 60 })).toBe(false); // noite
    expect(podeLigarNovidade({ ...base, agoraMin: 14 * 60, jaLigouHoje: true })).toBe(false);
  });
});
