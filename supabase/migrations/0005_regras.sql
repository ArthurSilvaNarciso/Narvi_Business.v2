-- Tododia · regras e leis: aceite do idoso, registros de acesso (Marco Civil), atendimento, familiares

-- Aceite da própria pessoa acompanhada, feito no celular dela (LGPD art. 11, I: consentimento do titular)
alter table public.aparelhos add column if not exists aceite_em timestamptz;

-- Marco Civil da Internet (Lei 12.965/2014, art. 15): guardar registros de acesso por 6 meses, em sigilo.
-- Só o servidor grava e lê. Apagados automaticamente após 6 meses (ver 0003_agendador.sql).
create table if not exists public.registros_acesso (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete set null,
  evento text not null check (char_length(evento) <= 40),
  ip text not null check (char_length(ip) <= 64),
  criado_em timestamptz not null default now()
);
create index if not exists registros_acesso_data on public.registros_acesso(criado_em);
alter table public.registros_acesso enable row level security;
revoke all on public.registros_acesso from anon, authenticated;

-- Atendimento (Decreto 7.962/2013, art. 4º: canal eletrônico, confirmação imediata, resposta em até 5 dias)
create table if not exists public.atendimentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  protocolo text not null unique check (protocolo ~ '^TD-[0-9]{8}-[A-Z0-9]{5}$'),
  tipo text not null check (tipo in ('duvida','cancelamento','arrependimento','lgpd','problema')),
  email text check (email is null or char_length(email) <= 254),
  mensagem text not null check (char_length(mensagem) between 1 and 2000),
  status text not null default 'aberto' check (status in ('aberto','respondido','fechado')),
  resposta text check (resposta is null or char_length(resposta) <= 4000),
  criado_em timestamptz not null default now(),
  respondido_em timestamptz
);
create index if not exists atendimentos_owner on public.atendimentos(owner_id, criado_em desc);
alter table public.atendimentos enable row level security;
create policy "atendimentos: dono lê" on public.atendimentos for select to authenticated using (owner_id = auth.uid());
-- a criação passa pelo servidor (gera protocolo e confirma); usuário não altera resposta nem status

-- Familiares que acompanham por link, sem conta (irmãos, netos)
create table if not exists public.familiares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  push jsonb,
  criado_em timestamptz not null default now(),
  visto_em timestamptz
);
create index if not exists familiares_owner on public.familiares(owner_id);
alter table public.familiares enable row level security;
create policy "familiares: dono lê" on public.familiares for select to authenticated using (owner_id = auth.uid());
create policy "familiares: dono cria" on public.familiares for insert to authenticated with check (owner_id = auth.uid() and push is null);
create policy "familiares: dono apaga" on public.familiares for delete to authenticated using (owner_id = auth.uid());

revoke all on public.atendimentos, public.familiares from anon;
