-- Tododia · agendador (roda no próprio Supabase, grátis).
-- A cada 5 minutos chama /api/cron/chamar, que decide quem deve receber a ligação.
-- ANTES DE RODAR: troque https://SEU-DOMINIO pelo endereço do app na Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

insert into public.app_config (chave, valor) values ('app_url', 'https://SEU-DOMINIO')
on conflict (chave) do update set valor = excluded.valor, atualizado_em = now();

select cron.unschedule('tododia-chamar') where exists (select 1 from cron.job where jobname = 'tododia-chamar');
select cron.schedule(
  'tododia-chamar',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := (select valor from public.app_config where chave = 'app_url') || '/api/cron/chamar',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron', (select valor from public.app_config where chave = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
