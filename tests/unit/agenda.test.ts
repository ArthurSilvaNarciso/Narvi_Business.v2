import { describe, expect, it } from "vitest";
import { decidir, endpointPermitido, minutos } from "@/lib/push/agenda";
import { novoToken, sha256Hex, tokenValido } from "@/lib/security/crypto";

const agora = new Date("2026-12-10T12:30:00Z"); // 9h30 em Brasília
const base = { agora, agoraMin: 9 * 60 + 30, alvoMin: 9 * 60, atendeuHoje: false };
const ch = (t: number, minAtras: number, extra = {}) => ({ dia: "2026-12-10", turno: 1 as const, tentativas: t, ultima_em: new Date(agora.getTime() - minAtras * 60000).toISOString(), atendida: false, aviso_enviado: false, ...extra });

describe("agenda da ligação diária", () => {
  it("não toca antes da hora", () => {
    expect(decidir({ ...base, agoraMin: 8 * 60 + 59, chamada: null }).acao).toBe("nada");
  });
  it("toca na hora certa", () => {
    expect(decidir({ ...base, chamada: null }).acao).toBe("tocar");
  });
  it("não toca de novo se já conversou hoje", () => {
    expect(decidir({ ...base, chamada: null, atendeuHoje: true }).acao).toBe("nada");
    expect(decidir({ ...base, chamada: ch(1, 30, { atendida: true }) }).acao).toBe("nada");
  });
  it("espera 15 minutos entre tentativas", () => {
    expect(decidir({ ...base, chamada: ch(1, 10) }).acao).toBe("nada");
    expect(decidir({ ...base, chamada: ch(1, 15) }).acao).toBe("tocar");
  });
  it("depois de 3 tentativas avisa a família uma única vez", () => {
    expect(decidir({ ...base, chamada: ch(3, 5) }).acao).toBe("nada");
    expect(decidir({ ...base, chamada: ch(3, 16) }).acao).toBe("avisar");
    expect(decidir({ ...base, chamada: ch(3, 60, { aviso_enviado: true }) }).acao).toBe("nada");
  });
  it("não começa a tocar muito depois do horário", () => {
    expect(decidir({ ...base, agoraMin: 9 * 60 + 181, chamada: null }).acao).toBe("nada");
    expect(decidir({ ...base, agoraMin: 9 * 60 + 181, chamada: ch(1, 20) }).acao).toBe("tocar");
  });
  it("converte horário", () => {
    expect(minutos("09:05")).toBe(545);
    expect(minutos("")).toBe(540);
  });
});

describe("segurança do canal de notificação", () => {
  it("aceita só serviços de push conhecidos, em https", () => {
    expect(endpointPermitido("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(endpointPermitido("https://web.push.apple.com/QH")).toBe(true);
    expect(endpointPermitido("https://updates.push.services.mozilla.com/wpush/v2/x")).toBe(true);
    expect(endpointPermitido("http://fcm.googleapis.com/x")).toBe(false);
    expect(endpointPermitido("https://fcm.googleapis.com.evil.com/x")).toBe(false);
    expect(endpointPermitido("https://169.254.169.254/latest")).toBe(false);
    expect(endpointPermitido("https://localhost/x")).toBe(false);
    expect(endpointPermitido("https://fcm.googleapis.com:8443/x")).toBe(false);
    expect(endpointPermitido("lixo")).toBe(false);
  });
  it("token do celular é forte e só o hash vai para o banco", () => {
    const t = novoToken();
    expect(tokenValido(t)).toBe(true);
    expect(novoToken()).not.toBe(t);
    expect(sha256Hex(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(tokenValido("../../etc")).toBe(false);
  });
});

import { remediosParaLembrar } from "@/lib/push/agenda";

describe("lembrete de remédio", () => {
  const rem = [{ nome: "Losartana 50 mg", horario: "08:00" }, { nome: "Sinvastatina", horario: "20:00" }];
  it("lembra na hora e até 1 hora depois, uma vez só", () => {
    expect(remediosParaLembrar(rem, [], 7 * 60 + 59)).toEqual([]);
    expect(remediosParaLembrar(rem, [], 8 * 60).map((r) => r.nome)).toEqual(["Losartana 50 mg"]);
    expect(remediosParaLembrar(rem, [], 9 * 60).map((r) => r.nome)).toEqual(["Losartana 50 mg"]);
    expect(remediosParaLembrar(rem, [], 9 * 60 + 1)).toEqual([]);
    expect(remediosParaLembrar(rem, [{ nome: "Losartana 50 mg", horario: "08:00" }], 8 * 60 + 10)).toEqual([]);
  });
});

import { remediosDoPlano, turnoDaHora, turnosDoDia } from "@/lib/push/agenda";
import { diaSemanaBR } from "@/lib/datas";

describe("planos", () => {
  it("Essencial liga só de segunda a sexta", () => {
    expect(turnosDoDia({ horario: "09:00", plano: "essencial", diaSemana: 6 })).toEqual([]);
    expect(turnosDoDia({ horario: "09:00", plano: "essencial", diaSemana: 0 })).toEqual([]);
    expect(turnosDoDia({ horario: "09:00", plano: "essencial", diaSemana: 3 })).toHaveLength(1);
    expect(turnosDoDia({ horario: "09:00", plano: "familia", diaSemana: 0 })).toHaveLength(1);
  });
  it("Cuidado+ faz a segunda ligação; nos outros planos ela é ignorada", () => {
    const t = turnosDoDia({ horario: "09:00", horario2: "19:00", plano: "cuidado", diaSemana: 2 });
    expect(t.map((x) => [x.turno, x.alvoMin, x.ateMin])).toEqual([[1, 540, 1139], [2, 1140, 1439]]);
    expect(turnosDoDia({ horario: "09:00", horario2: "19:00", plano: "familia", diaSemana: 2 })).toHaveLength(1);
    expect(turnosDoDia({ horario: "09:00", horario2: "09:30", plano: "cuidado", diaSemana: 2 })).toHaveLength(1); // perto demais
    expect(turnoDaHora(t, 10 * 60)).toBe(1);
    expect(turnoDaHora(t, 18 * 60 + 45)).toBe(2);
  });
  it("Essencial lembra só o primeiro remédio do dia", () => {
    const r = [{ nome: "B", horario: "20:00" }, { nome: "A", horario: "08:00" }];
    expect(remediosDoPlano(r, "essencial").map((x) => x.nome)).toEqual(["A"]);
    expect(remediosDoPlano(r, "familia")).toHaveLength(2);
  });
  it("dia da semana no fuso de Brasília", () => {
    expect(diaSemanaBR(new Date("2026-12-13T02:00:00Z"))).toBe(6); // sábado 23h em Brasília, domingo em UTC
  });
});

import { novoProtocolo } from "@/lib/security/crypto";

describe("protocolo de atendimento", () => {
  it("tem formato legível e não se repete", () => {
    const p = novoProtocolo(new Date("2026-12-10T15:00:00Z"));
    expect(p).toMatch(/^TD-20261210-[A-Z2-9]{5}$/);
    expect(new Set(Array.from({ length: 200 }, () => novoProtocolo())).size).toBe(200);
  });
});
