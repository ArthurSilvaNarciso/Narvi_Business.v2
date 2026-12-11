import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

/** Ligação grátis pelo app: a família cria o link, o celular do idoso ativa e conversa com a Clara. */
const shot = (p: Page, n: string) => p.screenshot({ path: `tests/e2e/telas/${n}.png` });
const CRON = "e2e-segredo-do-agendador-123";
const ENDPOINT = "https://fcm.googleapis.com/fcm/send/teste-e2e";
const CHAVES = { p256dh: "B" + "A".repeat(86), auth: "c2VncmVkby1kZS10ZXN0ZQ" };

const HORA_AGORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

test.describe.configure({ mode: "serial" });

let link = "";
let familia: Page;
let idoso: Page;

async function criarFamilia(page: Page) {
  await page.goto("/cadastro");
  await page.getByLabel("Seu nome").fill("Carlos Souza");
  await page.getByLabel("E-mail", { exact: true }).fill(`carlos.${Date.now()}@teste.com`);
  await page.getByLabel("Seu WhatsApp").fill("(24) 99811-2233");
  await page.getByLabel("Crie uma senha").fill("Clara2026ok");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await expect(page).toHaveURL(/boas-vindas/);
  await page.getByLabel("Nome completo").fill("Antônio Souza");
  await page.getByLabel("Como gosta de ser chamada").fill("Seu Antônio");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Passo 2 de 3")).toBeVisible();
  await page.getByLabel("Remédio 1", { exact: true }).fill("Losartana 50 mg");
  await page.getByLabel("Horário do remédio 1").fill(HORA_AGORA);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Passo 3 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(page).toHaveURL(/\/app\?bem-vindo=1/);
}

async function novoCelular(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "pt-BR", timezoneId: "America/Sao_Paulo", userAgent: "Mozilla/5.0 (Linux; Android 14; moto g54) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
  return ctx.newPage();
}

test("família cria o link de ativação do celular", async ({ browser }) => {
  familia = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, locale: "pt-BR", timezoneId: "America/Sao_Paulo" })).newPage();
  await criarFamilia(familia);
  await expect(familia.getByText("Ative a ligação no celular de Seu Antônio")).toBeVisible();
  await familia.getByText("Ative a ligação no celular de Seu Antônio").click();
  await expect(familia).toHaveURL(/\/app\/ajustes\/aparelho/);
  await shot(familia, "17-familia-ativar-celular");
  await familia.getByRole("button", { name: "Criar link de ativação" }).click();
  const campo = familia.getByLabel("Link de ativação");
  await expect(campo).toBeVisible();
  link = await campo.inputValue();
  expect(link).toMatch(/\/c\/ativar\/[A-Za-z0-9_-]{43}$/);
  await shot(familia, "18-familia-link-criado");
});

test("celular do idoso abre o link e vê a tela da Clara", async ({ browser }) => {
  idoso = await novoCelular(browser);
  await idoso.goto(new URL(link).pathname);
  await expect(idoso).toHaveURL(/\/c$/);
  await expect(idoso.getByRole("heading", { level: 1 })).toContainText("Seu Antônio");
  // antes de tudo, a própria pessoa decide (LGPD art. 11, I)
  await expect(idoso.getByRole("heading", { name: "Antes de começar" })).toBeVisible();
  await expect(idoso.getByText("assistente virtual")).toBeVisible();
  await expect(idoso.getByRole("link", { name: "Falar com a Clara agora" })).toHaveCount(0);
  expect((await idoso.request.post("/api/clara/fala", { data: { falas: [], modo: "aparelho" } })).status()).toBe(401);
  await shot(idoso, "19a-idoso-aceite");
  await idoso.getByRole("button", { name: "Concordo" }).click();
  await expect(idoso.getByRole("button", { name: "Ativar as ligações" })).toBeVisible();
  await shot(idoso, "19-idoso-ativar");

  const man = await (await idoso.request.get("/c/manifest.webmanifest")).json();
  expect(man.start_url).toMatch(/^\/c\/ativar\//);
  expect(man.scope).toBe("/c");
});

test("o link do celular não dá acesso à conta da família", async () => {
  await idoso.goto("/app");
  await expect(idoso).toHaveURL(/\/entrar/);
  expect((await idoso.request.get("/api/conta/exportar")).status()).toBe(401);
  expect((await idoso.request.post("/api/clara/fala", { data: { falas: [] } })).status()).toBe(401); // modo família exige login
});

test("canal de notificação: só aceita serviços de push reais", async () => {
  const ruim = await idoso.request.post("/api/aparelho/push", { data: { endpoint: "https://169.254.169.254/latest/meta-data", keys: CHAVES } });
  expect(ruim.status()).toBe(400);
  const ok = await idoso.request.post("/api/aparelho/push", { data: { endpoint: ENDPOINT, keys: CHAVES } });
  expect(ok.status()).toBe(200);
  await familia.reload();
  await expect(familia.getByText("Ativo · recebe a ligação")).toBeVisible();
  await expect(familia.getByRole("button", { name: "Fazer o celular tocar agora" })).toBeVisible();
  await shot(familia, "20-familia-celular-ativo");
});

test("agendador exige a senha interna", async ({ request }) => {
  expect((await request.post("/api/cron/chamar")).status()).toBe(401);
  expect((await request.post("/api/cron/chamar", { headers: { "x-cron": "chute-qualquer-coisa-123" } })).status()).toBe(401);
  const r = await request.post("/api/cron/chamar", { headers: { "x-cron": CRON }, timeout: 30000 });
  expect(r.status()).toBe(200);
  const j = await r.json();
  expect(j.ok).toBe(true);
  expect(j.verificados).toBeGreaterThanOrEqual(1);
});

test("idoso atende a Clara e a família recebe a ligação de verdade", async () => {
  await idoso.goto("/c");
  await idoso.getByRole("link", { name: "Falar com a Clara agora" }).click();
  await expect(idoso).toHaveURL(/\/c\/chamada/);
  await expect(idoso.getByText("está ligando…", { exact: true })).toBeVisible();
  await shot(idoso, "21-idoso-tocando");
  await idoso.getByRole("button", { name: "Atender" }).click();
  await expect(idoso.getByText("Aqui é a Clara")).toBeVisible();
  await idoso.getByRole("button", { name: "Teclado" }).click();
  for (const t of ["Bom dia, Clara. Dormi bem", "Já tomei o remédio"]) {
    await idoso.getByLabel("Sua resposta").fill(t);
    await idoso.getByRole("button", { name: "Enviar resposta" }).click();
    await expect(idoso.getByText(t)).toBeVisible();
    await expect(idoso.getByRole("button", { name: "Enviar resposta" })).toBeEnabled({ timeout: 15000 });
  }
  await shot(idoso, "22-idoso-conversa");
  await idoso.getByRole("button", { name: "Desligar" }).click();
  await expect(idoso.getByText("Obrigada pela conversa, Seu Antônio!")).toBeVisible();
  await shot(idoso, "23-idoso-fim");

  const dados = await (await familia.request.get("/api/conta/exportar")).json();
  const reais = dados.ligacoes.filter((l: { teste: boolean }) => !l.teste);
  expect(reais).toHaveLength(1);
  expect(reais[0].status).toBe("atendida");
  expect(dados.celulares[0].notificacoes_ativas).toBe(true);
  await familia.goto("/app");
  await expect(familia.getByText("Ligação de hoje")).toBeVisible();
});

test("idoso confirma o remédio e a família vê", async () => {
  await idoso.goto("/c");
  await expect(idoso.getByRole("heading", { name: "Seus remédios de hoje" })).toBeVisible();
  await idoso.getByRole("button", { name: "Já tomei" }).click();
  await expect(idoso.getByText("Tomado", { exact: true })).toBeVisible();
  await shot(idoso, "24-idoso-remedio");
  const falso = await idoso.request.post("/api/aparelho/tomei", { data: { horario: "03:00", nome: "Remédio inventado" } });
  expect(falso.status()).toBe(404);
  await familia.goto("/app");
  await expect(familia.getByText(/Tomou às/)).toBeVisible();
});

test("botão Preciso de ajuda avisa a família na hora", async () => {
  await idoso.goto("/c");
  await idoso.getByRole("button", { name: "Preciso de ajuda" }).click();
  await expect(idoso.getByText("Avisar Carlos agora?")).toBeVisible();
  await shot(idoso, "25-idoso-ajuda-confirmar");
  await idoso.getByRole("button", { name: "Sim, avisar" }).click();
  await expect(idoso.getByText("Avisamos Carlos.")).toBeVisible();
  await expect(idoso.getByRole("link", { name: "Ligar 192" })).toHaveAttribute("href", "tel:192");
  await shot(idoso, "26-idoso-ajuda-enviada");

  const dados = await (await familia.request.get("/api/conta/exportar")).json();
  expect(dados.mensagens.some((m: { conteudo: string }) => m.conteudo.startsWith("URGENTE: Seu Antônio apertou o botão"))).toBe(true);
  await familia.goto("/app");
  await expect(familia.getByText("Pedido de ajuda pelo botão").first()).toBeVisible();
  // o pedido de ajuda não conta como a conversa do dia
  await expect(familia.getByText("Ligação de hoje")).toBeVisible();
  await shot(familia, "27-familia-hoje-ajuda");
});

test("família liga os alertas no próprio celular", async () => {
  await familia.goto("/app/ajustes");
  await expect(familia.getByText("Alertas neste celular")).toBeVisible();
  await expect(familia.getByRole("switch", { name: "Alertas neste celular" })).toHaveAttribute("aria-checked", "false");
  const ruim = await familia.request.post("/api/familia/push", { data: { endpoint: "https://evil.example.com/x", keys: CHAVES } });
  expect(ruim.status()).toBe(400);
  expect((await idoso.request.post("/api/familia/push", { data: { endpoint: ENDPOINT, keys: CHAVES } })).status()).toBe(401);
  await shot(familia, "28-familia-ajustes");
});

test("família manda recado, a Clara mostra no celular e a família vê que foi lido", async () => {
  await familia.goto("/app");
  await familia.getByRole("link", { name: "Mandar recado para Seu Antônio" }).click();
  await expect(familia).toHaveURL(/\/app\/recados/);
  await familia.getByLabel("Recado para Seu Antônio").fill("Pai, passo aí no domingo. Te amo.");
  await familia.getByRole("button", { name: "Enviar recado" }).click();
  await expect(familia.getByText("Pai, passo aí no domingo. Te amo.").first()).toBeVisible();
  await idoso.goto("/c");
  const card = idoso.getByRole("region", { name: "Recado de Carlos" });
  await expect(card).toBeVisible();
  await expect(card.getByRole("button", { name: "Ouvir recado" })).toBeVisible();
  await shot(idoso, "29-idoso-recado");
  await idoso.emulateMedia({ reducedMotion: "reduce" });
  const ax = await new AxeBuilder({ page: idoso }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(ax.violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  await expect.poll(async () => {
    await familia.goto("/app/recados");
    return familia.getByText(/Lido às/).count();
  }).toBeGreaterThan(0);
  // o celular não marca recado de outra família
  expect((await idoso.request.post("/api/aparelho/recado-lido", { data: { id: "3f1c2a9e-4b7d-4e2a-9c1d-7a2b3c4d5e6f" } })).ok()).toBe(true);
});

test("a pessoa responde o recado com um toque e liga para a família", async () => {
  await idoso.goto("/c");
  const card = idoso.getByRole("region", { name: "Recado de Carlos" });
  await card.getByRole("button", { name: "Também te amo" }).click();
  await expect(card.getByRole("status")).toContainText("Você respondeu: “Também te amo”");
  await idoso.reload();
  await expect(idoso.getByRole("region", { name: "Recado de Carlos" }).getByRole("status")).toBeVisible();
  // ligar para a família: ligação comum, com o número da família
  const ligar = idoso.getByRole("link", { name: /Ligar para / }).first();
  await expect(ligar).toHaveAttribute("href", /^tel:\+\d{11,}$/);
  await shot(idoso, "30-idoso-respondeu");
  // só respostas da lista, uma vez, e só do celular ativado
  expect((await idoso.request.post("/api/aparelho/recado-resposta", { data: { id: "3f1c2a9e-4b7d-4e2a-9c1d-7a2b3c4d5e6f", resposta: "Mande dinheiro" } })).status()).toBe(400);
  expect((await idoso.request.post("/api/aparelho/recado-resposta", { data: { id: "3f1c2a9e-4b7d-4e2a-9c1d-7a2b3c4d5e6f", resposta: "Estou bem" } })).status()).toBe(409);
  expect((await familia.request.post("/api/aparelho/recado-resposta", { data: { id: "3f1c2a9e-4b7d-4e2a-9c1d-7a2b3c4d5e6f", resposta: "Estou bem" } })).status()).toBe(401);
  await familia.goto("/app/recados");
  await expect(familia.getByText("Seu Antônio respondeu")).toBeVisible();
  await expect(familia.getByText("Também te amo")).toBeVisible();
  await familia.goto("/app");
  await expect(familia.getByText(/respondeu “Também te amo”/)).toBeVisible();
});

test("remover o celular desliga o link na hora", async () => {
  await familia.goto("/app/ajustes/aparelho");
  await familia.getByRole("button", { name: /^Remover / }).click();
  await expect(familia.getByText("Nenhum celular ainda.")).toBeVisible();
  await idoso.goto("/c");
  await expect(idoso.getByText("Abra aqui o link")).toBeVisible();
  expect((await idoso.request.post("/api/aparelho/push", { data: { endpoint: ENDPOINT, keys: CHAVES } })).status()).toBe(401);
  await idoso.goto(new URL(link).pathname);
  await expect(idoso).toHaveURL(/\/c\?erro=link/);
  await expect(idoso.getByText("Este link não vale mais")).toBeVisible();
});
