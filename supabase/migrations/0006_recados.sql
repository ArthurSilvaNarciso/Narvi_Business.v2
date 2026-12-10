-- Tododia · recados da família para a pessoa acompanhada
create table if not exists public.recados (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  autor text not null check (char_length(autor) between 1 and 40),
  texto text not null check (char_length(texto) between 1 and 280),
  criado_em timestamptz not null default now(),
  lido_em timestamptz
);
create index if not exists recados_owner on public.recados(owner_id, criado_em desc);
alter table public.recados enable row level security;
create policy "recados: dono lê" on public.recados for select to authenticated using (owner_id = auth.uid());
create policy "recados: dono cria" on public.recados for insert to authenticated with check (owner_id = auth.uid() and lido_em is null);
create policy "recados: dono apaga" on public.recados for delete to authenticated using (owner_id = auth.uid());
-- "lido" só é marcado pelo celular da pessoa, pelo servidor
revoke all on public.recados from anon;
