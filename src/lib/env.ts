import "server-only";

/**
 * Configuração lida das variáveis de ambiente.
 * Sem as chaves do Supabase, o app roda em "modo demonstração":
 * tudo funciona, mas os dados ficam em memória/arquivo local.
 */
const e = process.env;

export const env = {
  supabaseUrl: e.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnon: e.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseService: e.SUPABASE_SERVICE_ROLE_KEY ?? "",
  sessionSecret: e.SESSION_SECRET ?? "",
  // Na Vercel o domínio de produção vem sozinho (VERCEL_PROJECT_PRODUCTION_URL).
  appUrl: (e.NEXT_PUBLIC_APP_URL || (e.VERCEL_PROJECT_PRODUCTION_URL ? `https://${e.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, ""),
  anthropicKey: e.ANTHROPIC_API_KEY ?? "",
  anthropicModel: e.ANTHROPIC_MODEL ?? "claude-haiku-5-5",
  waToken: e.WHATSAPP_TOKEN ?? "",
  waPhoneId: e.WHATSAPP_PHONE_NUMBER_ID ?? "",
  waAppSecret: e.WHATSAPP_APP_SECRET ?? "",
  waVerifyToken: e.WHATSAPP_VERIFY_TOKEN ?? "",
  waTemplate: e.WHATSAPP_TEMPLATE_RESUMO ?? "",
  mpToken: e.MERCADOPAGO_ACCESS_TOKEN ?? "",
  mpWebhookSecret: e.MERCADOPAGO_WEBHOOK_SECRET ?? "",
  cronSecret: e.CRON_SECRET ?? "",
  // Ligação telefônica de verdade (Twilio): conta, chave e o número da Clara (+55...)
  twilioSid: e.TWILIO_ACCOUNT_SID ?? "",
  twilioToken: e.TWILIO_AUTH_TOKEN ?? "",
  twilioNumero: e.TWILIO_NUMERO ?? "",
  twilioVoz: e.TWILIO_VOZ || "Polly.Camila-Neural",
  // só para testes automáticos: não disca de verdade, mas aceita os avisos assinados
  twilioSimular: e.TWILIO_SIMULAR === "1",
  // e-mails da equipe Narvi que podem abrir o painel /admin (separados por vírgula)
  adminEmails: (e.ADMIN_EMAILS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean),
};

export const mode = {
  supabase: Boolean(env.supabaseUrl && env.supabaseAnon),
  anthropic: Boolean(env.anthropicKey),
  whatsapp: Boolean(env.waToken && env.waPhoneId),
  mercadopago: Boolean(env.mpToken),
  telefone: Boolean(env.twilioSid && env.twilioToken && /^\+55\d{10,11}$/.test(env.twilioNumero)),
};

export const isDemo = !mode.supabase;

if (process.env.NODE_ENV === "production" && isDemo && !env.sessionSecret && process.env.NEXT_PHASE !== "phase-production-build") {
  // Em produção sem Supabase é obrigatório definir SESSION_SECRET.
  console.warn("[tododia] Modo demonstração em produção sem SESSION_SECRET: sessões usarão um segredo temporário.");
}
