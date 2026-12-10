-- Tododia · ligação por telefone de verdade, memória da Clara e novidades pesquisadas

-- Como a Clara chega na pessoa: pelo app no celular dela ou ligando para o telefone (fixo ou celular)
alter table public.idosos add column if not exists canal text not null default 'app' check (canal in ('app', 'telefone'));

-- Estado de cada ligação telefônica em andamento (só o servidor lê e grava)
create table if not exists public.ligacoes_voz (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  call_sid text unique check (call_sid is null or call_sid ~ '^CA[0-9a-f]{32}$'),
  tipo text not null check (tipo in ('diaria', 'lembrete', 'novidade', 'recebida', 'teste')),
  turno smallint check (turno in (1, 2)),
  remedio_nome text,
  remedio_horario text,
  novidade_id uuid,
  etapa text not null default 'conversa' check (etapa in ('aceite', 'conversa')),
  falas jsonb not null default '[]',
  silencios smallint not null default 0,
  turnos_fala smallint not null default 0,
  status text not null default 'discando' check (status in ('discando', 'simulada', 'em_curso', 'encerrada', 'sem_resposta', 'falhou')),
  duracao_seg integer,
  criado_em timestamptz not null default now(),
  atendida_em timestamptz,
  encerrada_em timestamptz,
  ligacao_id uuid references public.ligacoes(id) on delete set null
);
create index if not exists ligacoes_voz_owner on public.ligacoes_voz(owner_id, criado_em desc);
alter table public.ligacoes_voz enable row level security;
revoke all on public.ligacoes_voz from anon, authenticated;

-- O que a Clara aprendeu sobre a pessoa (nas conversas) ou a família contou
create table if not exists public.memorias (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('gosto', 'pessoa', 'rotina', 'saude', 'acompanhar')),
  texto text not null check (char_length(texto) between 2 and 200),
  busca text check (busca is null or char_length(busca) between 3 and 200),
  fonte text not null check (fonte in ('ligacao', 'familia')),
  criado_em timestamptz not null default now()
);
create index if not exists memorias_owner on public.memorias(owner_id, criado_em desc);
alter table public.memorias enable row level security;
create policy "memorias: dono lê" on public.memorias for select to authenticated using (owner_id = auth.uid());
create policy "memorias: família adiciona" on public.memorias for insert to authenticated with check (owner_id = auth.uid() and fonte = 'familia');
create policy "memorias: dono apaga" on public.memorias for delete to authenticated using (owner_id = auth.uid());
revoke all on public.memorias from anon;

-- Novidades que a Clara pesquisou para contar (sempre com a fonte)
create table if not exists public.novidades (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  memoria_id uuid references public.memorias(id) on delete cascade,
  texto text not null check (char_length(texto) between 5 and 400),
  fonte_nome text not null check (char_length(fonte_nome) between 1 and 120),
  fonte_url text not null check (fonte_url ~ '^https://'),
  ligar boolean not null default false,
  criado_em timestamptz not null default now(),
  contada_em timestamptz
);
create index if not exists novidades_owner on public.novidades(owner_id, criado_em desc);
alter table public.novidades enable row level security;
create policy "novidades: dono lê" on public.novidades for select to authenticated using (owner_id = auth.uid());
create policy "novidades: dono apaga" on public.novidades for delete to authenticated using (owner_id = auth.uid());
revoke all on public.novidades from anon;

-- Conferência rápida do número que ligou (ligação recebida)
create index if not exists idosos_telefone on public.idosos(telefone) where canal = 'telefone';
