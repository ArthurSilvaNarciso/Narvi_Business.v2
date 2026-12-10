import { expect, test, type Page } from "@playwright/test";

/** Fluxo completo de uma família nova, em tamanho de celular, com capturas de tela. */
const email = `marta.${Date.now()}@teste.com`;
const senha = "Clara2026ok";
const shot = (p: Page, n: string) => p.screenshot({ path: `tests/e2e/telas/${n}.png` });

test.describe.configure({ mode: "serial" });

test("página inicial carrega com chamada para cadastro", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Alguém liga para sua mãe todo dia");
  await shot(page, "01-inicio");
});

test("cadastro, primeiros passos, ligação de teste e resumo", async ({ page }) => {
  await page.goto("/cadastro");
  await shot(page, "02-cadastro");
  // validação: sem aceitar os termos
  await page.getByLabel("Seu nome").fill("Marta Ferreira");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Seu WhatsApp").fill("(24) 99876-5432");
  await page.getByLabel("Crie uma senha").fill(senha);
  await page.getByRole("button", { name: "Criar conta grátis" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("aceitar os Termos");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta grátis" }).click();

  await expect(page).toHaveURL(/boas-vindas/);
  await shot(page, "03-passo1");
  await page.getByLabel("Nome completo").fill("Lúcia Ferreira");
  await page.getByLabel("Como gosta de ser chamada").fill("Dona Lúcia");
  await page.getByLabel("Idade", { exact: true }).fill("78");
  await page.getByLabel("Telefone dela").fill("(24) 3342-1100");
  await page.getByLabel("Cidade").fill("Volta Redonda");
  await page.getByLabel("Assuntos de que ela gosta").fill("novela das seis, o neto Pedrinho, plantas");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("concorda");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continuar" }).click();

  await expect(page.getByText("Passo 2 de 3")).toBeVisible();
  await page.getByLabel("Remédio 1", { exact: true }).fill("Losartana 50 mg");
  await page.getByRole("button", { name: "Adicionar remédio" }).click();
  await page.getByLabel("Remédio 2", { exact: true }).fill("Sinvastatina 20 mg");
  await page.getByLabel("Horário do remédio 2").fill("20:00");
  await shot(page, "04-passo2");
  await page.getByRole("button", { name: "Continuar" }).click();

  await expect(page.getByText("Passo 3 de 3")).toBeVisible();
  await expect(page.getByLabel("WhatsApp", { exact: true })).toHaveValue("(24) 99876-5432");
  await shot(page, "05-passo3");
  await page.getByRole("button", { name: "Concluir" }).click();

  await expect(page).toHaveURL(/\/app\?bem-vindo=1/);
  await expect(page.getByRole("heading", { name: "Dona Lúcia" })).toBeVisible();
  await shot(page, "06-hoje-vazio");

  await page.getByRole("link", { name: "Ligar agora" }).click();
  await shot(page, "07-chamada-tocando");
  await page.getByRole("button", { name: "Atender" }).click();
  await expect(page.getByText("Aqui é a Clara")).toBeVisible();
  await page.getByRole("button", { name: "Teclado" }).click();
  for (const t of ["Dormi bem, graças a Deus", "Levei um tombo ontem na cozinha", "Tá bom, vou chamar a vizinha"]) {
    await page.getByLabel("Sua resposta").fill(t);
    await page.getByRole("button", { name: "Enviar resposta" }).click();
    await expect(page.getByText(t)).toBeVisible();
    await expect(page.getByRole("button", { name: "Enviar resposta" })).toBeEnabled({ timeout: 15000 });
  }
  await expect(page.getByText("ligue 192")).toBeVisible();
  await shot(page, "08-chamada-conversa");
  await page.getByRole("button", { name: "Desligar" }).click();
  await expect(page.getByText("Alerta urgente · resumo salvo")).toBeVisible();
  await expect(page.getByText("envio simulado")).toBeVisible();
  await shot(page, "09-chamada-resumo");

  await page.getByRole("link", { name: "Ver ligação completa" }).click();
  await expect(page.getByText("Possível queda ou sinal grave").first()).toBeVisible();
  await shot(page, "10-ligacao-detalhe");

  await page.goto("/app");
  await expect(page.getByText("Urgente").first()).toBeVisible();
  await shot(page, "11-hoje-com-alerta");
  await page.goto("/app/relatorio");
  await expect(page.getByText("ligações atendidas")).toBeVisible();
  await shot(page, "12-relatorio");
  await page.goto("/app/ajustes");
  await shot(page, "13-ajustes");
  await page.goto("/app/ajustes/privacidade");
  await expect(page.getByText("Concordância da pessoa acompanhada")).toBeVisible();
  await shot(page, "14-privacidade");

  // exportação LGPD contém os dados
  const r = await page.request.get("/api/conta/exportar");
  expect(r.status()).toBe(200);
  const dados = await r.json();
  expect(dados.pessoa_acompanhada.nome).toBe("Lúcia Ferreira");
  expect(dados.ligacoes.length).toBe(1);
  expect(dados.consentimentos.map((c: { tipo: string }) => c.tipo).sort()).toEqual(["consentimento_idoso", "dados_saude", "privacidade", "termos"]);
});

test("ligação de exemplo toca e mostra o resumo", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/app/chamada?exemplo=1");
  await page.getByRole("button", { name: "Atender" }).click();
  await expect(page.getByText("O Pedrinho!")).toBeVisible({ timeout: 40000 });
  await expect(page.getByText("Resumo que a Marta recebeu")).toBeVisible({ timeout: 40000 });
  await shot(page, "15-exemplo-resumo");
});

test("plano: troca em modo de teste", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/app/relatorio/medico");
  await expect(page.getByText("Disponível no plano Cuidado+")).toBeVisible();
  await page.goto("/app/ajustes/plano");
  await page.locator("input[value=cuidado]").check();
  await page.getByRole("button", { name: "Continuar para o pagamento" }).click();
  await expect(page.getByText("Plano alterado")).toBeVisible();
  await shot(page, "16-plano");

  // Cuidado+: segunda ligação do dia e relatório para o médico
  await page.goto("/app/ajustes/pessoa");
  await page.getByLabel("Segunda ligação do dia (opcional)").fill("19:00");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Salvo.")).toBeVisible();
  await page.goto("/app/relatorio/medico");
  await expect(page.getByRole("heading", { name: "Lúcia Ferreira" })).toBeVisible();
  await expect(page.getByText("Remédios (confirmação pelo próprio paciente no app)")).toBeVisible();
  await expect(page.getByText("Losartana 50 mg")).toBeVisible();
  await shot(page, "29-relatorio-medico");
});

test("excluir conta apaga tudo e impede novo login", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/app/ajustes/privacidade");
  await page.getByLabel("Para confirmar, digite EXCLUIR").fill("excluir");
  await page.getByRole("button", { name: /Excluir minha conta/ }).click();
  await expect(page).toHaveURL(/conta=excluida/);
  await page.goto("/entrar");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("incorretos");
});
