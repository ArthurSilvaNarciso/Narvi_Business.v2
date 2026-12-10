import { createHmac, randomBytes } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/**
 * Ligação telefônica de verdade (Twilio), simulada: o teste faz o papel da operadora,
 * mandando os avisos assinados que ela mandaria durante a ligação.
 */
const PORTA = Number(process.env.E2E_PORT ?? 3100);
const BASE = `http://localhost:${PORTA}`;
const TOKEN = "e2e-token-da-twilio";
const CRON = "e2e-segredo-do-agendador-123";
const shot = (p: Page, n: string) => p.screenshot({ path: `tests/e2e/telas/${n}.png` });

const assinar = (url: string, p: Record<string, string>) => createHmac("sha1", TOKEN).update(url + Object.keys(p).sort().map((k) => k + p[k]).join(""), "utf8").digest("base64");
async function operadora(req: APIRequestContext, caminho: string, p: Record<string, string>, assinatura?: string) {
  const r = await req.post(BASE + caminho, { form: p, headers: { "x-twilio-signature": assinatura ?? assinar(BASE + caminho, p) } });
  return { status: r.status(), xml: await r.text() };
}
const sid = () => "CA" + randomBytes(16).toString("hex");
const telAleatorio = () => `(24) 9${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
const HORA_AGORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

test.describe.configure({ mode: "serial" });

let familia: Page;
let telefone = "";
const digitos = () => "+55" + telefone.replace(/\D/g, "");

async function cadastrar(page: Page, nome: string, chamada: string, tel: string, horario?: string) {
  await page.goto("/cadastro");
  await page.getByLabel("Seu nome").fill(nome);
  await page.getByLabel("E-mail", { exact: true }).fill(`${nome.split(" ")[0].toLowerCase()}.${Date.now()}@teste.com`);
  await page.getByLabel("Seu WhatsApp").fill("(24) 99811-2233");
  await page.getByLabel("Crie uma senha").fill("Clara2026ok");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await expect(page).toHaveURL(/boas-vindas/);
  await page.getByLabel("Nome completo").fill(chamada.replace(/^(Dona|Seu) /, "") + " Silva");
  await page.getByLabel("Como gosta de ser chamada").fill(chamada);
  await page.getByLabel("Telefone dela").fill(tel);
  if (horario) await page.getByLabel("Horário", { exact: true }).fill(horario);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Passo 2 de 3")).toBeVisible();
  await page.getByLabel("Remédio 1", { exact: true }).fill("Losartana 50 mg");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Passo 3 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(page).toHaveURL(/\/app\?bem-vindo=1/);
}
async function ultimaVoz(page: Page) {
  const d = await (await page.request.get("/api/conta/exportar")).json();
  return d.ligacoes_telefone[0] as { id: string; tipo: string; status: string };
}

test("família escolhe ligação por telefone e manda a Clara ligar", async ({ browser }) => {
  familia = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, locale: "pt-BR", timezoneId: "America/Sao_Paulo" })).newPage();
  telefone = telAleatorio();
  await cadastrar(familia, "Marta Teles", "Dona Lúcia", telefone);
  // com telefone cadastrado, a Clara já liga para o telefone: não pede para ativar celular
  await expect(familia.getByText("Ative a ligação no celular de Dona Lúcia")).toHaveCount(0);
  await familia.goto("/app/ajustes/telefone");
  await expect(familia.getByRole("radio", { name: /Ligação de telefone/ })).toBeChecked();
  await expect(familia.getByText("(24) 3000-0000")).toBeVisible();
  await shot(familia, "30-telefone-ajustes");
  await familia.getByRole("button", { name: "Ligar para Dona Lúcia agora" }).click();
  await expect(familia.getByText(/Ligando para Dona Lúcia agora/)).toBeVisible();
  const v = await ultimaVoz(familia);
  expect(v).toMatchObject({ tipo: "teste", status: "simulada" });
});

test("aviso sem a assinatura da operadora é recusado", async ({ request }) => {
  const v = await ultimaVoz(familia);
  expect((await operadora(request, `/api/voz/ligacao?v=${v.id}`, { CallSid: sid() }, "assinatura-falsa")).status).toBe(403);
  expect((await operadora(request, `/api/voz/turno?v=${v.id}`, { SpeechResult: "oi" }, "")).status).toBe(403);
  // assinatura de outro endereço não vale aqui
  const p = { CallSid: sid() };
  expect((await operadora(request, `/api/voz/ligacao?v=${v.id}`, p, assinar(BASE + "/api/voz/ligacao?v=outro", p))).status).toBe(403);
});

test("primeira ligação: a Clara pede o sim, conversa, aprende e a família vê tudo", async ({ request }) => {
  const v = await ultimaVoz(familia);
  const CallSid = sid();
  const ini = await operadora(request, `/api/voz/ligacao?v=${v.id}`, { CallSid, AnsweredBy: "human" });
  expect(ini.status).toBe(200);
  expect(ini.xml).toContain("<Gather");
  expect(ini.xml).toContain("Posso ligar todo dia?");
  expect(ini.xml).toContain('language="pt-BR"');

  let r = await operadora(request, `/api/voz/turno?v=${v.id}`, { CallSid, SpeechResult: "Pode sim, minha filha" });
  expect(r.xml).toContain("Que bom!");
  const falas = ["Dormi bem, graças a Deus", "Eu gosto muito do sacolão do bairro, sempre pego os melhores preços", "Já tomei a losartana depois do café", "Meu neto Pedrinho vem domingo", "Tá bom, um beijo", "Tchau", "Tchau"];
  for (const f of falas) {
    if (r.xml.includes("<Hangup/>")) break;
    r = await operadora(request, `/api/voz/turno?v=${v.id}`, { CallSid, SpeechResult: f });
    expect(r.status).toBe(200);
  }
  expect(r.xml).toContain("<Hangup/>");
  // outra ligação (CallSid diferente) não entra nesta conversa
  expect((await operadora(request, `/api/voz/turno?v=${v.id}`, { CallSid: sid(), SpeechResult: "oi" })).xml).toContain("<Hangup/>");
  expect((await operadora(request, `/api/voz/status?v=${v.id}`, { CallSid, CallStatus: "completed", CallDuration: "190" })).status).toBe(204);

  await familia.goto("/app");
  await expect(familia.getByText("Ligação de hoje")).toBeVisible();
  await expect(familia.getByText("Gosta de sacolão do bairro").first()).toBeVisible();
  await shot(familia, "31-hoje-telefone");
  await familia.goto("/app/memoria");
  await expect(familia.getByText("Gosta de sacolão do bairro")).toBeVisible();
  await expect(familia.getByText("A Clara acompanha para ela")).toBeVisible();
  await expect(familia.getByText("Neto: Pedrinho")).toBeVisible();
  await shot(familia, "32-o-que-a-clara-sabe");
  const d = await (await familia.request.get("/api/conta/exportar")).json();
  expect(d.consentimentos.some((c: { tipo: string; aceito: boolean }) => c.tipo === "aceite_idoso" && c.aceito)).toBe(true);
  expect(d.ligacoes.some((l: { transcricao: { texto: string }[] }) => l.transcricao.some((f) => f.texto.includes("sacolão")))).toBe(true);
});

test("família conta algo à Clara e apaga o que não quiser", async () => {
  await familia.goto("/app/memoria");
  await familia.getByText("Acompanhar", { exact: true }).click();
  await familia.getByPlaceholder("Ex.: ofertas do sacolão do bairro").fill("Missa da paróquia São José");
  await familia.getByRole("button", { name: "Anotar" }).click();
  await expect(familia.getByText("Missa da paróquia São José", { exact: true })).toBeVisible();
  await familia.getByRole("button", { name: "Apagar: Missa da paróquia São José" }).click();
  await expect(familia.getByText("Missa da paróquia São José", { exact: true })).toHaveCount(0);
});

test("ela liga para o número da Clara e é atendida; número desconhecido não", async ({ request }) => {
  const estranho = await operadora(request, "/api/voz/recebida", { CallSid: sid(), From: "+5511988887777", To: "+552430000000" });
  expect(estranho.xml).toContain("só atende as pessoas acompanhadas");
  expect(estranho.xml).toContain("<Hangup/>");
  const ela = await operadora(request, "/api/voz/recebida", { CallSid: sid(), From: digitos(), To: "+552430000000" });
  expect(ela.xml).toContain("Que bom que a senhora ligou");
  expect(ela.xml).toContain("<Gather");
});

test("agendador liga na hora; se ela disser não, a Clara para de ligar e avisa a família", async ({ browser, request }) => {
  const outra = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, locale: "pt-BR", timezoneId: "America/Sao_Paulo" })).newPage();
  await cadastrar(outra, "Paulo Reis", "Seu Jorge", telAleatorio(), HORA_AGORA);
  const cron = await request.post(BASE + "/api/cron/chamar", { headers: { "x-cron": CRON } });
  expect(cron.ok()).toBe(true);
  const v = await ultimaVoz(outra);
  expect(v).toMatchObject({ tipo: "diaria", status: "simulada" });
  const CallSid = sid();
  // caixa postal: não conversa
  const maquina = await operadora(request, `/api/voz/ligacao?v=${v.id}`, { CallSid, AnsweredBy: "machine_start" });
  expect(maquina.xml).toContain("<Hangup/>");
  expect((await ultimaVoz(outra)).status).toBe("sem_resposta");

  // nova tentativa: atende e diz não
  await outra.goto("/app/ajustes/telefone");
  await outra.getByRole("button", { name: "Ligar para Seu Jorge agora" }).click();
  await expect(outra.getByText(/Ligando para Seu Jorge agora/)).toBeVisible();
  const v2 = await ultimaVoz(outra);
  const sid2 = sid();
  expect((await operadora(request, `/api/voz/ligacao?v=${v2.id}`, { CallSid: sid2, AnsweredBy: "human" })).xml).toContain("Posso ligar todo dia?");
  const nao = await operadora(request, `/api/voz/turno?v=${v2.id}`, { CallSid: sid2, SpeechResult: "Não, obrigado" });
  expect(nao.xml).toContain("Não vou mais ligar");
  expect(nao.xml).toContain("<Hangup/>");
  await outra.goto("/app/ajustes/telefone");
  await expect(outra.getByRole("radio", { name: /Pelo app no celular/ })).toBeChecked();
  const d = await (await outra.request.get("/api/conta/exportar")).json();
  expect(d.consentimentos.some((c: { tipo: string; aceito: boolean }) => c.tipo === "aceite_idoso" && !c.aceito)).toBe(true);
});
