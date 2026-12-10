-- Tododia · ligação grátis pelo app (notificação que toca no celular do idoso)
create extension if not exists pgcrypto;

-- Configuração interna: só o servidor (service role) lê e grava. Sem nenhuma política = nenhum usuário acessa.
create table if not exists public.app_config (
  chave text primary key check (char_length(chave) <= 40),
  valor text not null check (char_length(valor) <= 4000),
  atualizado_em timestamptz not null default now()
);
alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;
insert into public.app_config (chave, valor)
values ('cron_secret', encode(gen_random_bytes(24), 'hex'))
on conflict (chave) do nothing;

-- Celulares do idoso, ativados por link. O token fica só como hash.
create table if not exists public.aparelhos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  push jsonb,
  criado_em timestamptz not null default now(),
  ativado_em timestamptz,
  visto_em timestamptz
);
create index if not exists aparelhos_owner on public.aparelhos(owner_id);
alter table public.aparelhos enable row level security;
create policy "aparelhos: dono lê" on public.aparelhos for select to authenticated using (owner_id = auth.uid());
create policy "aparelhos: dono cria" on public.aparelhos for insert to authenticated
  with check (owner_id = auth.uid() and push is null and ativado_em is null);
create policy "aparelhos: dono apaga" on public.aparelhos for delete to authenticated using (owner_id = auth.uid());

-- Tentativas de ligação do dia (gravadas só pelo servidor)
create table if not exists public.chamadas (
  owner_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  turno smallint not null default 1 check (turno in (1, 2)), -- 2 = segunda ligação do dia (plano Cuidado+)
  tentativas int not null default 0 check (tentativas between 0 and 10),
  ultima_em timestamptz,
  atendida boolean not null default false,
  aviso_enviado boolean not null default false,
  primary key (owner_id, dia, turno)
);
alter table public.chamadas enable row level security;
create policy "chamadas: dono lê" on public.chamadas for select to authenticated using (owner_id = auth.uid());

revoke all on public.aparelhos, public.chamadas from anon;
