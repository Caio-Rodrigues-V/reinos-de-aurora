-- Tabela de personagens (até 4 por conta)
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 24),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_characters_user_id on public.characters(user_id);

-- Ativa Row Level Security
alter table public.characters enable row level security;

-- Usuário só lê os próprios personagens
create policy "characters_select_own"
  on public.characters
  for select
  using (auth.uid() = user_id);

-- Usuário só cria para si mesmo e no máximo 4 personagens por conta
create policy "characters_insert_own_max_4"
  on public.characters
  for insert
  with check (
    auth.uid() = user_id
    and (
      select count(*) from public.characters c where c.user_id = auth.uid()
    ) < 4
  );

-- Usuário só atualiza os próprios personagens
create policy "characters_update_own"
  on public.characters
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Usuário só exclui os próprios personagens
create policy "characters_delete_own"
  on public.characters
  for delete
  using (auth.uid() = user_id);
