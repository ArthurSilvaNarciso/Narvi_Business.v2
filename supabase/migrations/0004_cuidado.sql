-- Tododia · remédio confirmado pelo idoso e avisos no celular da família

-- Segunda ligação do dia (plano Cuidado+)
alter table public.idosos add column if not exists horario2 time;

-- Lembretes de remédio do dia: "lembrado" (notificação enviada), "tomou" ou "pulou".
create table if not exists public.tomadas (
  owner_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  horario time not null,
  nome text not null check (char_length(nome) between 1 and 80),
  status text not null check (status in ('lembrado','tomou','pulou')),
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, dia, horario, nome)
);
alter table public.tomadas enable row level security;
create policy "tomadas: dono lê" on public.tomadas for select to authenticated using (owner_id = auth.uid());

-- Celulares da família que recebem alertas por notificação (grátis, sem WhatsApp).
create table if not exists public.familia_push (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000 and endpoint ~ '^https://'),
  push jsonb not null,
  criado_em timestamptz not null default now()
);
create index if not exists familia_push_owner on public.familia_push(owner_id);
alter table public.familia_push enable row level security;
create policy "familia_push: dono lê" on public.familia_push for select to authenticated using (owner_id = auth.uid());
create policy "familia_push: dono cria" on public.familia_push for insert to authenticated with check (owner_id = auth.uid());
create policy "familia_push: dono apaga" on public.familia_push for delete to authenticated using (owner_id = auth.uid());

revoke all on public.tomadas, public.familia_push from anon;
