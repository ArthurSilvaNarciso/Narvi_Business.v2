# Tododia

App web instalável (PWA) em que a **Clara**, uma assistente de voz, conversa todo dia com o idoso que mora sozinho e manda à família um resumo pelo WhatsApp: humor, remédio, sono e sinais de alerta.

- **Front:** Next.js 15 (App Router), React 19, Tailwind 4, PWA instalável
- **Banco e login:** Supabase (Postgres + Auth), com RLS em todas as tabelas
- **IA:** Anthropic (conversa e resumo), com regras de segurança que a IA não pode rebaixar
- **Avisos:** WhatsApp Cloud API (oficial da Meta)
- **Cobrança:** Mercado Pago, assinatura recorrente com 7 dias grátis
- **LGPD:** aceites gravados e imutáveis, exportação dos dados em JSON, exclusão da conta, política e termos

### Ligação grátis pelo app
A Clara não usa telefone (nada de Twilio ou Retell): a família cria um **link de ativação** em *Ajustes → Ligação no celular* e manda para o celular do idoso. No horário marcado, o celular **toca como uma chamada** (notificação do próprio app). Ele toca uma vez e conversa com a Clara pela voz do celular.
- Sem atender: nova tentativa a cada 15 min (3 no total) e depois aviso à família no WhatsApp.
- Custo: R$ 0 de telefonia. Só a IA (Anthropic), menos de R$ 0,05 por ligação, ou R$ 0 no modo roteiro.
- Funciona no Android (Chrome) e no iPhone com iOS 16.4 ou mais recente (precisa *Adicionar à Tela de Início*).
- Quem agenda é o próprio Supabase (pg_cron), a cada 5 minutos. As chaves de notificação (VAPID) se criam sozinhas no primeiro uso.

### Regras e leis (dentro do app)
- **Aceite da própria pessoa** no celular dela antes da primeira ligação (LGPD art. 11, I). Sem aceite, nada toca.
- **Cancelar pelo app**, com resumo do contrato antes e protocolo na hora; até 7 dias depois de pagar vira pedido de reembolso integral (CDC art. 49; Decreto 7.962/2013).
- **Registros de acesso por 6 meses** (Marco Civil art. 15) e **limpeza automática**: conversa completa some após 12 meses, fica o resumo.
- **Direitos LGPD no app**: baixar tudo, corrigir, excluir, operadores, prazos e pedido ao encarregado.
- **Novo aceite** automático quando a versão dos termos muda (`src/lib/lgpd.ts`).

### Ecossistema
| Porta | Quem | O que faz |
|---|---|---|
| `/app` | Família que contrata | Tudo, inclusive mandar recados que a Clara lê em voz alta |
| Telefone da Clara | Pessoa acompanhada (sem app) | A Clara liga de verdade para o fixo ou celular, conversa, lembra do remédio e atende quando ela liga de volta |
| `/app/memoria` | Família | O que a Clara aprendeu sobre ela e as novidades que pesquisou (com fonte) |
| `/c` | Pessoa acompanhada | Relógio grande, letra maior (AA), a Clara fala ao toque, recados da família, remédios, jardim da semana, ajuda |
| `/f` | Irmãos e netos (link, sem conta) | Resumos, remédios, alertas e recados |
| `/ajuda` | Qualquer pessoa | Perguntas e atendimento com protocolo |
| `/admin` | Equipe (`ADMIN_EMAILS`) | Números do negócio e respostas; sem dados de saúde |

### Planos (aplicados pelo app)
| | Essencial | Família | Cuidado+ |
|---|---|---|---|
| Ligações | segunda a sexta | todo dia | todo dia + segunda ligação (opcional, ex.: 19h) |
| Lembrete de remédio | 1º do dia | todos | todos |
| WhatsApp | só alertas | resumo diário + alertas | resumo diário + alertas |
| Relatório para o médico | — | — | 30 dias, para imprimir ou salvar em PDF |

### Cuidado no dia a dia
- **Lembrete de remédio:** na hora de cada remédio, o celular do idoso recebe "Hora do remédio" com o botão **Já tomei**, que funciona direto na notificação. A família vê em *Hoje* o que foi tomado e a que horas.
- **Preciso de ajuda:** botão grande na tela do idoso, com confirmação. Avisa na hora **todos** os contatos (WhatsApp e celular) e mostra o botão **Ligar 192**.
- **Alertas grátis no celular da família:** em *Ajustes → Alertas neste celular*. Resumos, alertas, ligação não atendida e pedidos de ajuda chegam como notificação, mesmo sem o WhatsApp da Meta configurado.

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
| `npm test` | Lógica: senhas, assinaturas de webhook (Meta e Mercado Pago), limite de tentativas, validação, regras da Clara, agenda das ligações e bloqueio de endereços falsos de notificação (34 testes) |
| `npm run test:db` | Banco real (Postgres 16 local): RLS, um usuário não vê nem altera dados de outro, aceites imutáveis, assinatura não se autoativa, segredos internos invisíveis, celular de outra família inacessível, exclusão em cascata (22 testes, com recados) |
| `npm run build && npm run test:e2e` | Celular (iPhone 13) de ponta a ponta: cadastro → onboarding → ligação → resumo → relatório → exportar → excluir conta, mais 12 ataques (IDOR, XSS, força bruta, cookie forjado, CSRF, injeção de prompt, webhooks sem assinatura, redirecionamento aberto, cadastro em massa) e 7 testes do celular do idoso: link, conversa real, link não abre a conta da família, SSRF, agendador protegido e revogação (36 testes, com recado lido no celular, acessibilidade axe também na tela do idoso e telas de 320 px) |

---

## Publicar (cerca de 10 minutos)

### 1. Supabase
1. Crie um projeto em [supabase.com](https://supabase.com) (região **São Paulo**).
2. **SQL Editor** → rode, nesta ordem: `0001_init.sql`, `0002_chamadas.sql`, `0004_cuidado.sql`, `0005_regras.sql`, `0006_recados.sql`, `0007_voz.sql` e, por último, `0003_agendador.sql` (pasta `supabase/migrations`). No `0003`, troque `https://SEU-DOMINIO` pelo endereço do app na Vercel.
3. **Authentication → URL Configuration**
   - Site URL: `https://SEU-DOMINIO`
   - Redirect URLs: `https://SEU-DOMINIO/auth/confirmar`
4. **Authentication → Email Templates:** traduza para português (opcional).
5. **Project Settings → API:** copie a URL, a `anon key` e a `service_role key`.

### 2. Vercel
1. **Add New → Project** → importe `Narvi_Business.v2` e escolha o ramo **`tododia`**.
2. Framework: Next.js (detectado sozinho).
3. Em **Environment Variables**, as obrigatórias são as 3 do Supabase. O jeito mais fácil é **Integrations → Supabase**, que preenche sozinho:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Clique em **Deploy**. Confira em `https://SEU-DOMINIO/api/saude`: precisa aparecer `"modo":"producao"`.

### 3. Anthropic (Clara inteligente)
- Em [console.anthropic.com](https://console.anthropic.com), crie uma API Key e cadastre-a em `ANTHROPIC_API_KEY`.
- Sem a chave, a Clara segue um roteiro fixo, e os alertas por regra continuam funcionando.

### 4. Ligação por telefone de verdade (Twilio)
A Clara liga para o telefone da pessoa (fixo ou celular), conversa por voz e atende quando ela liga de volta. Sem isso, as ligações saem pelo app no celular dela.
1. Crie a conta em [twilio.com](https://www.twilio.com) e compre um **número brasileiro** (Phone Numbers). Para número local, a Twilio pede os dados da empresa: CNPJ, comprovante de endereço no Brasil e o registro comercial.
2. No número comprado, em **Voice → A call comes in**, coloque `https://SEU-DOMINIO/api/voz/recebida` (HTTP POST).
3. Cadastre na Vercel:
   - `TWILIO_ACCOUNT_SID` e `TWILIO_AUTH_TOKEN` (página inicial do Console)
   - `TWILIO_NUMERO`: o número da Clara no formato `+5524...`
   - opcional `TWILIO_VOZ` (padrão `Polly.Camila-Neural`, voz feminina em português)
4. Rode a migração `0007_voz.sql`. Em **Ajustes → Como a Clara liga**, toque em **Ligar para … agora** para testar.

Como funciona: o agendador disca na hora marcada; a Twilio fala o texto da Clara, ouve a resposta (reconhecimento de fala em pt-BR) e manda para `/api/voz/turno`, que devolve a próxima fala. Todo aviso da Twilio é conferido pela assinatura (`X-Twilio-Signature`). Na primeira ligação, a Clara se apresenta e pergunta se pode ligar todo dia; se a pessoa disser não, as ligações param e a família é avisada. Caixa postal é detectada e conta como não atendida.

Memória e novidades: depois de cada conversa, a Clara anota gostos, pessoas e rotina (`/app/memoria`). Para interesses que mudam (ofertas do sacolão, jogo do time, missa), ela pesquisa uma vez por dia na internet (ferramenta de busca da Anthropic, só com `ANTHROPIC_API_KEY`), guarda a novidade **com a fonte** e conta na próxima ligação. Se for por tempo limitado, liga para avisar (no máximo 1 vez por dia, entre 10h e 19h, longe da ligação diária). Planos Família e Cuidado+.

Custos de referência (preços públicos da Twilio para o Brasil, em dólar): ligação para celular US$ 0,0663/min, para fixo US$ 0,031/min, número local US$ 4,25/mês, cada vez que a Clara ouve uma resposta US$ 0,02, voz neural US$ 0,0032 a cada 100 letras. Busca na internet: US$ 10 a cada mil buscas.

### 5. WhatsApp Cloud API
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

### 6. Mercado Pago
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
- [ ] Telefone fixo: não incluído de propósito, porque a ligação é grátis pelo app. Para quem não tem smartphone, um dia dá para integrar telefonia paga.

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
