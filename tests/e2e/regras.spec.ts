import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

/** Regras e leis + ecossistema: recusa do idoso, cancelamento, ajuda, painel, familiares, acessibilidade. */
const shot = (p: Page, n: string) => p.screenshot({ path: `tests/e2e/telas/${n}.png` });
const SENHA = "Clara2026ok";
test.describe.configure({ mode: "serial" });

async function novaConta(browser: Browser, email: string, nome = "Paula Lima", pessoa = "Dona Zélia") {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, locale: "pt-BR", timezoneId: "America/Sao_Paulo" })).newPage();
  await page.goto("/cadastro");
  await page.getByLabel("Seu nome").fill(nome);
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Seu WhatsApp").fill("(21) 99876-1234");
  await page.getByLabel("Crie uma senha").fill(SENHA);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await expect(page).toHaveURL(/boas-vindas/);
  await page.getByLabel("Nome completo").fill(pessoa.replace("Dona ", "") + " Lima");
  await page.getByLabel("Como gosta de ser chamada").fill(pessoa);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Passo 2 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Passo 3 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(page).toHaveURL(/\/app\?bem-vindo=1/);
  return page;
}

let paula: Page;
const emailPaula = `paula.${Date.now()}@teste.com`;

test("a pessoa acompanhada pode recusar, e a Clara não liga", async ({ browser }) => {
  paula = await novaConta(browser, emailPaula);
  await paula.goto("/app/ajustes/aparelho");
  await paula.getByRole("button", { name: "Criar link de ativação" }).click();
  const link = await paula.getByLabel("Link de ativação").inputValue();
  const zelia = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
  await zelia.goto(new URL(link).pathname);
  await zelia.getByRole("button", { name: "Agora não" }).click();
  await expect(zelia.getByText("A Clara não vai ligar.")).toBeVisible();
  await zelia.reload();
  await expect(zelia.getByRole("button", { name: "Ativar as ligações" })).toHaveCount(0);
  expect((await zelia.request.post("/api/aparelho/push", { data: { endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: "B" + "A".repeat(86), auth: "c2VncmVkby1kZS10ZXN0ZQ" } } })).status()).toBe(403);
  // a recusa fica registrada para a família ver
  const dados = await (await paula.request.get("/api/conta/exportar")).json();
  expect(dados.consentimentos.some((c: { tipo: string; aceito: boolean }) => c.tipo === "aceite_idoso" && !c.aceito)).toBe(true);
});

test("cancelar pelo app, com resumo do contrato e protocolo (CDC e Decreto 7.962)", async () => {
  await paula.goto("/app/ajustes/plano");
  await expect(paula.getByRole("heading", { name: "Resumo do contrato" })).toBeVisible();
  await expect(paula.getByText(/devolvemos 100%/).first()).toBeVisible();
  await paula.getByRole("button", { name: "Cancelar assinatura" }).click();
  await paula.getByRole("button", { name: "Confirmar cancelamento" }).click();
  await expect(paula.locator("p[role=alert]")).toContainText("Marque a caixa");
  await paula.getByLabel("Quer contar o motivo? (opcional)").fill("Só testando");
  await paula.getByRole("checkbox").check();
  await paula.getByRole("button", { name: "Confirmar cancelamento" }).click();
  await expect(paula.getByText("Pronto, cancelado.")).toBeVisible();
  await expect(paula.getByText(/TD-\d{8}-[A-Z0-9]{5}/)).toBeVisible();
  await shot(paula, "30-cancelado");
  await paula.reload();
  await expect(paula.getByText("Cancelado")).toBeVisible();
  await expect(paula.getByRole("button", { name: "Cancelar assinatura" })).toHaveCount(0);
});

test("central de ajuda: protocolo na hora, com e sem conta", async ({ browser }) => {
  const anon = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await anon.goto("/ajuda");
  await expect(anon.getByRole("heading", { name: "Como posso ajudar?" })).toBeVisible();
  await anon.getByText("Como cancelo?").click();
  await expect(anon.getByText(/Ajustes → Plano e pagamento/)).toBeVisible();
  await anon.getByLabel("Seu e-mail").fill("visitante@teste.com");
  await anon.getByLabel("Mensagem").fill("Funciona no celular da minha avó?");
  await anon.getByRole("button", { name: "Enviar" }).click();
  await expect(anon.getByText("Mensagem recebida")).toBeVisible();
  await shot(anon, "31-ajuda");

  await paula.goto("/ajuda?tipo=lgpd");
  await expect(paula.getByLabel("Seu e-mail")).toHaveCount(0);
  await paula.getByLabel("Mensagem").fill("Quero saber quais dados vocês guardam da minha mãe.");
  await paula.getByRole("button", { name: "Enviar" }).click();
  await expect(paula.getByText("Mensagem recebida")).toBeVisible();
  await paula.reload();
  await expect(paula.getByRole("heading", { name: "Seus pedidos" })).toBeVisible();
});

test("painel Narvi: escondido para clientes, completo para a equipe", async ({ browser }) => {
  expect((await paula.goto("/admin"))?.status()).toBe(404);
  const equipe = await novaConta(browser, "admin@narvi.test", "Equipe Narvi", "Dona Teste");
  await equipe.goto("/admin");
  await expect(equipe.getByRole("heading", { name: "Painel Narvi" })).toBeVisible();
  await expect(equipe.getByText("Receita mensal")).toBeVisible();
  await expect(equipe.getByText("Quero saber quais dados vocês guardam da minha mãe.")).toBeVisible();
  await shot(equipe, "32-painel");
  const pedido = equipe.locator("li", { hasText: "Quero saber quais dados" });
  await pedido.getByRole("textbox").fill("Guardamos cadastro, remédios e resumos. Você pode baixar tudo em Ajustes.");
  await pedido.getByRole("button", { name: "Responder" }).click();
  await expect(equipe.getByText("Quero saber quais dados vocês guardam da minha mãe.")).toHaveCount(0);
  await paula.goto("/ajuda");
  await expect(paula.getByText(/Guardamos cadastro, remédios e resumos/)).toBeVisible();
});

test("família inteira: irmão acompanha pelo link, só leitura", async ({ browser }) => {
  await paula.goto("/app/ajustes/familia");
  await paula.getByLabel("Quem vai acompanhar?").fill("Ricardo (irmão)");
  await paula.getByRole("button", { name: "Criar link" }).click();
  const link = await paula.getByLabel("Link do familiar").inputValue();
  expect(link).toMatch(/\/f\/ativar\/[A-Za-z0-9_-]{43}$/);
  const ricardo = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
  await ricardo.goto(new URL(link).pathname);
  await expect(ricardo).toHaveURL(/\/f$/);
  await expect(ricardo.getByRole("heading", { level: 1 })).toHaveText("Dona Zélia");
  await expect(ricardo.getByText("Alertas neste celular")).toBeVisible();
  await shot(ricardo, "33-familiar");
  await ricardo.goto("/app");
  await expect(ricardo).toHaveURL(/\/entrar/);
  expect((await ricardo.request.get("/api/conta/exportar")).status()).toBe(401);
  await paula.goto("/app/ajustes/familia");
  await paula.getByRole("button", { name: /Remover Ricardo/ }).click();
  await expect(paula.getByText("Ninguém ainda.")).toBeVisible();
  await ricardo.goto("/f");
  await expect(ricardo.getByText("Abra aqui o link")).toBeVisible();
});

test("termos e privacidade explicam direitos, prazos e cancelamento", async ({ page }) => {
  await page.goto("/privacidade");
  for (const t of ["Seus direitos (LGPD art. 18)", "Por quanto tempo guardamos", "Com quem compartilhamos", "A pessoa acompanhada decide"]) await expect(page.getByRole("heading", { name: t })).toBeVisible();
  await expect(page.getByText(/6 meses, por exigência do Marco Civil/)).toBeVisible();
  await page.goto("/termos");
  await expect(page.getByRole("heading", { name: "6. Cancelamento e arrependimento" })).toBeVisible();
  await expect(page.getByText(/art\. 49/)).toBeVisible();
});

test("acessibilidade: sem problemas graves nas telas principais (axe)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const url of ["/", "/entrar", "/cadastro", "/ajuda", "/privacidade", "/termos"]) {
    await page.goto(url);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(r.violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => `${url}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await page.goto("/entrar");
  await page.getByLabel("E-mail", { exact: true }).fill(emailPaula);
  await page.getByLabel("Senha", { exact: true }).fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/app$/);
  for (const url of ["/app", "/app/ligacoes", "/app/relatorio", "/app/ajustes", "/app/ajustes/plano", "/app/ajustes/familia"]) {
    await page.goto(url);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const graves = r.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(graves.map((v) => `${url}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
  }
});

test("nenhuma tela vaza para o lado no celular pequeno (320px)", async ({ browser }) => {
  const p = await (await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true })).newPage();
  await p.goto("/entrar");
  await p.getByLabel("E-mail", { exact: true }).fill(emailPaula);
  await p.getByLabel("Senha", { exact: true }).fill(SENHA);
  await p.getByRole("button", { name: "Entrar" }).click();
  await expect(p).toHaveURL(/\/app$/);
  for (const url of ["/", "/ajuda", "/termos", "/app", "/app/ligacoes", "/app/relatorio", "/app/ajustes", "/app/ajustes/plano", "/app/ajustes/aparelho", "/app/ajustes/familia", "/app/ajustes/privacidade"]) {
    await p.goto(url);
    const [sw, cw] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw, url).toBeLessThanOrEqual(cw);
  }
});
