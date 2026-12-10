-- Tododia: estrutura inicial
-- Cada linha pertence a um usuário (owner_id = auth.uid()).
-- RLS ligado em todas as tabelas: ninguém lê ou altera dados de outra família.

create extension if not exists pgcrypto;

-- Perfil do responsável (filho/filha) -------------------------------------
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 60),
  whatsapp text not null default '' check (whatsapp ~ '^(55\d{10,11})?$'),
  criado_em timestamptz not null default now()
);

-- Pessoa acompanhada (v1: uma por conta) -----------------------------------
create table public.idosos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 60),
  apelido text not null default '' check (char_length(apelido) <= 30),
  idade int check (idade between 40 and 120),
  cidade text not null default '' check (char_length(cidade) <= 50),
  telefone text not null default '' check (telefone ~ '^(55\d{10,11})?$'),
  horario time not null default '09:00',
  gostos text not null default '' check (char_length(gostos) <= 240),
  consentimento_idoso boolean not null default false,
  consentimento_em timestamptz,
  criado_em timestamptz not null default now()
);

create table public.remedios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 50),
  horario time not null,
  criado_em timestamptz not null default now()
);
create index on public.remedios(owner_id);

create table public.contatos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 40),
  parentesco text not null default '' check (char_length(parentesco) <= 20),
  whatsapp text not null check (whatsapp ~ '^55\d{10,11}$'),
  ordem int not null default 1 check (ordem between 1 and 3),
  recebe_whatsapp boolean not null default true,
  criado_em timestamptz not null default now()
);
create index on public.contatos(owner_id);

create table public.ligacoes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  inicio timestamptz not null default now(),
  duracao_seg int not null default 0 check (duracao_seg between 0 and 7200),
  status text not null check (status in ('atendida','nao_atendeu')),
  nivel text not null check (nivel in ('ok','warn','urg')),
  humor text not null default '' check (char_length(humor) <= 30),
  remedio text not null default '' check (char_length(remedio) <= 40),
  resumo text not null default '' check (char_length(resumo) <= 800),
  motivo text not null default '' check (char_length(motivo) <= 240),
  transcricao jsonb not null default '[]'::jsonb,
  teste boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on public.ligacoes(owner_id, inicio desc);

-- Consentimentos LGPD: só inserção (registro imutável) ---------------------
create table public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('termos','privacidade','dados_saude','whatsapp','consentimento_idoso','aceite_idoso')),
  versao text not null check (char_length(versao) <= 20),
  aceito boolean not null,
  ip_hash text not null default '',
  criado_em timestamptz not null default now()
);
create index on public.consentimentos(owner_id, tipo, criado_em desc);

create table public.assinaturas (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  plano text not null default 'familia' check (plano in ('essencial','familia','cuidado')),
  status text not null default 'teste' check (status in ('teste','pendente','ativa','pausada','cancelada')),
  mp_preapproval_id text,
  teste_ate timestamptz,
  atualizado_em timestamptz not null default now()
);

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  canal text not null default 'whatsapp' check (canal in ('whatsapp')),
  destino text not null,
  conteudo text not null check (char_length(conteudo) <= 1200),
  status text not null check (status in ('enviada','simulada','erro')),
  criado_em timestamptz not null default now()
);
create index on public.mensagens(owner_id, criado_em desc);

create table public.auditoria (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  acao text not null check (char_length(acao) <= 60),
  detalhe jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);
create index on public.auditoria(owner_id, criado_em desc);

-- RLS -----------------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.idosos enable row level security;
alter table public.remedios enable row level security;
alter table public.contatos enable row level security;
alter table public.ligacoes enable row level security;
alter table public.consentimentos enable row level security;
alter table public.assinaturas enable row level security;
alter table public.mensagens enable row level security;
alter table public.auditoria enable row level security;

create policy "perfil: dono lê" on public.perfis for select to authenticated using (id = auth.uid());
create policy "perfil: dono cria" on public.perfis for insert to authenticated with check (id = auth.uid());
create policy "perfil: dono altera" on public.perfis for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- tabelas comuns: dono faz tudo
do $$
declare t text;
begin
  foreach t in array array['idosos','remedios','contatos','ligacoes'] loop
    execute format('create policy "%1$s: dono lê" on public.%1$I for select to authenticated using (owner_id = auth.uid())', t);
    execute format('create policy "%1$s: dono cria" on public.%1$I for insert to authenticated with check (owner_id = auth.uid())', t);
    execute format('create policy "%1$s: dono altera" on public.%1$I for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t);
    execute format('create policy "%1$s: dono apaga" on public.%1$I for delete to authenticated using (owner_id = auth.uid())', t);
  end loop;
end $$;

-- consentimentos e auditoria: dono lê e cria; ninguém altera ou apaga pela API
create policy "consentimentos: dono lê" on public.consentimentos for select to authenticated using (owner_id = auth.uid());
create policy "consentimentos: dono cria" on public.consentimentos for insert to authenticated with check (owner_id = auth.uid());
create policy "auditoria: dono lê" on public.auditoria for select to authenticated using (owner_id = auth.uid());
create policy "auditoria: dono cria" on public.auditoria for insert to authenticated with check (owner_id = auth.uid());

-- mensagens: dono lê e registra; envio real acontece no servidor
create policy "mensagens: dono lê" on public.mensagens for select to authenticated using (owner_id = auth.uid());
create policy "mensagens: dono cria" on public.mensagens for insert to authenticated with check (owner_id = auth.uid());

-- assinatura: dono só lê e pode criar a de teste; status pago só muda pelo servidor (service role, via webhook)
create policy "assinatura: dono lê" on public.assinaturas for select to authenticated using (owner_id = auth.uid());
create policy "assinatura: dono cria teste" on public.assinaturas for insert to authenticated
  with check (owner_id = auth.uid() and status = 'teste' and mp_preapproval_id is null);

-- Perfil e assinatura de teste criados no cadastro ------------------------
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, whatsapp)
  values (new.id,
          coalesce(left(new.raw_user_meta_data->>'nome', 60), ''),
          case when coalesce(new.raw_user_meta_data->>'whatsapp','') ~ '^55\d{10,11}$' then new.raw_user_meta_data->>'whatsapp' else '' end);
  insert into public.assinaturas (owner_id, plano, status, teste_ate)
  values (new.id, 'familia', 'teste', now() + interval '7 days');
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Sem acesso anônimo a nada
revoke all on all tables in schema public from anon;
