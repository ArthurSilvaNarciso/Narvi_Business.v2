# Tododia

App web instalável (PWA) em que a **Clara**, uma assistente de voz, conversa todo dia com o idoso que mora sozinho e manda à família um resumo pelo WhatsApp: humor, remédio, sono e sinais de alerta.

- **Front:** Next.js 15 (App Router), React 19, Tailwind 4, PWA instalável
- **Banco e login:** Supabase (Postgres + Auth), com RLS em todas as tabelas
- **IA:** Anthropic (conversa e resumo), com regras de segurança que a IA não pode rebaixar
- **Avisos:** WhatsApp Cloud API (oficial da Meta)
- **Cobrança:** Mercado Pago, assinatura recorrente com 7 dias grátis
- **LGPD:** aceites gravados e imutáveis, exportação dos dados em JSON, exclusão da conta, política e termos

Sem nenhuma chave configurada, o app roda em **modo demonstração**: tudo funciona, mas os dados ficam temporários.

---

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # pode deixar vazio para usar o modo demonstração
npm run dev                  # http://localhost:3000
```

## Testes

| Comando | O que testa |
|---|---|
| `npm test` | Lógica: senhas, assinaturas de webhook (Meta e Mercado Pago), limite de tentativas, validação, regras da Clara (16 testes) |
| `npm run test:db` | Banco real (Postgres 16 local): RLS, um usuário não vê nem altera dados de outro, aceites imutáveis, assinatura não se autoativa, exclusão em cascata (10 testes) |
| `npm run build && npm run test:e2e` | Celular (iPhone 13) de ponta a ponta: cadastro → onboarding → ligação → resumo → relatório → exportar → excluir conta, mais 12 ataques (IDOR, XSS, força bruta, cookie forjado, CSRF, injeção de prompt, webhooks sem assinatura, redirecionamento aberto, cadastro em massa) |

---

## Publicar (cerca de 10 minutos)

### 1. Supabase
1. Crie um projeto em [supabase.com](https://supabase.com) (região **São Paulo**).
2. **SQL Editor** → cole e rode `supabase/migrations/0001_init.sql`.
3. **Authentication → URL Configuration**
   - Site URL: `https://SEU-DOMINIO`
   - Redirect URLs: `https://SEU-DOMINIO/auth/confirmar`
4. **Authentication → Email Templates:** traduza para português (opcional).
5. **Project Settings → API:** copie a URL, a `anon key` e a `service_role key`.

### 2. Vercel
1. **Add New → Project** → importe `Narvi_Business.v2` e escolha o ramo **`tododia`**.
2. Framework: Next.js (detectado sozinho).
3. Em **Environment Variables**, cadastre as variáveis do `.env.example`. As obrigatórias são:
   - `NEXT_PUBLIC_APP_URL`
   - `SESSION_SECRET` (gere com `openssl rand -hex 32`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Clique em **Deploy**. Confira em `https://SEU-DOMINIO/api/saude`: precisa aparecer `"modo":"producao"`.

### 3. Anthropic (Clara inteligente)
- Em [console.anthropic.com](https://console.anthropic.com), crie uma API Key e cadastre-a em `ANTHROPIC_API_KEY`.
- Sem a chave, a Clara segue um roteiro fixo, e os alertas por regra continuam funcionando.

### 4. WhatsApp Cloud API
1. Em [developers.facebook.com](https://developers.facebook.com), crie um app do tipo Business e adicione o produto **WhatsApp**.
2. Cadastre:
   - `WHATSAPP_TOKEN`: token permanente de usuário do sistema
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_APP_SECRET`
3. Configure o webhook:
   - Callback URL: `https://SEU-DOMINIO/api/webhooks/whatsapp`
   - Verify token: o mesmo valor que você puser em `WHATSAPP_VERIFY_TOKEN`
4. Crie um template de **Utilidade** com uma variável `{{1}}` (o texto do resumo). Depois de aprovado, cadastre o nome dele em `WHATSAPP_TEMPLATE_RESUMO`.
5. Sem o token, as mensagens ficam registradas como "simulada" no app.

### 5. Mercado Pago
1. Pegue as credenciais em **Suas integrações → Credenciais de produção** e cadastre `MERCADOPAGO_ACCESS_TOKEN`.
2. Em **Webhooks**, configure:
   - URL: `https://SEU-DOMINIO/api/webhooks/mercadopago`
   - Evento: **Planos e assinaturas**
   - Copie a assinatura secreta para `MERCADOPAGO_WEBHOOK_SECRET`.
3. Sem o token, a troca de plano funciona em modo teste.

Depois de cadastrar ou alterar variáveis, faça **Redeploy** na Vercel.

---

## Antes de abrir ao público (checklist)
- [ ] Preencher a razão social, o CNPJ e o encarregado (DPO) em `src/lib/lgpd.ts` e revisar a política e os termos com um advogado.
- [ ] Trocar o limitador de tentativas em memória (`src/lib/security/ratelimit.ts`) por Upstash Redis, porque a Vercel roda várias instâncias.
- [ ] Ligar o **Leaked password protection** e a **confirmação de e-mail** no Supabase Auth.
- [ ] Conectar um domínio próprio e configurar o SMTP próprio no Supabase (o SMTP padrão tem limite baixo de envio).
- [ ] Ligação de voz por telefone: ainda não está incluída. Hoje a conversa acontece no app, com o microfone do celular. Para ligar no telefone fixo, dá para integrar Retell, Vapi ou Twilio.

## Estrutura
```
src/app/(auth)       entrar, cadastro, recuperar senha
src/app/app          área logada: Hoje, Ligações, Relatório, Ajustes, Chamada
src/app/api          Clara (fala/finalizar), exportar dados, webhooks, saúde
src/app/auth         retorno dos links de e-mail do Supabase
src/lib/clara        motor da Clara (prompt, regras de alerta, resumo)
src/lib/integrations Anthropic, WhatsApp, Mercado Pago
src/lib/store        acesso a dados: Supabase ou demonstração
supabase/migrations  tabelas, RLS, gatilhos
tests/               unit, db (RLS) e e2e (fluxo + ataques)
```
