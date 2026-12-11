-- Tododia · a pessoa acompanhada responde o recado com um toque
alter table public.recados add column if not exists resposta text check (resposta is null or char_length(resposta) between 1 and 80);
alter table public.recados add column if not exists respondido_em timestamptz;
-- só o servidor (celular ativado da pessoa) grava a resposta; a família só lê
drop policy if exists "recados: dono cria" on public.recados;
create policy "recados: dono cria" on public.recados for insert to authenticated
  with check (owner_id = auth.uid() and lido_em is null and resposta is null and respondido_em is null);
