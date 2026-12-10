import { defineConfig, devices } from "@playwright/test";

const PORTA = Number(process.env.E2E_PORT ?? 3100);
const exe = process.env.PW_CHROMIUM ?? (process.env.CI ? undefined : "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome");

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    launchOptions: exe ? { executablePath: exe } : undefined,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "celular", use: { ...devices["iPhone 13"], browserName: "chromium", launchOptions: exe ? { executablePath: exe } : undefined } },
  ],
  webServer: {
    command: `NEXT_PUBLIC_APP_URL=http://localhost:${PORTA} TWILIO_ACCOUNT_SID=ACe2e0000000000000000000000000000 TWILIO_AUTH_TOKEN=e2e-token-da-twilio TWILIO_NUMERO=+552430000000 TWILIO_SIMULAR=1 ADMIN_EMAILS=admin@narvi.test CRON_SECRET=e2e-segredo-do-agendador-123 LIMITE_CADASTROS_HORA=100 DEMO_DATA_FILE=/tmp/tododia-e2e.json npx next start -p ${PORTA}`,
    url: `http://localhost:${PORTA}/api/saude`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
