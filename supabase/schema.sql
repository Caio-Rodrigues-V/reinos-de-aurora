-- Tabela de personagens (até 4 por conta)
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 3 and 16),
  nome_lower text generated always as (lower(nome)) stored,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_characters_user_id on public.characters(user_id);
create unique index if not exists idx_characters_nome_lower on public.characters(nome_lower);

create or replace function public.nick_disponivel(p_nome text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select
    char_length(trim(p_nome)) between 3 and 16
    and lower(trim(p_nome)) not in ('admin', 'gm', 'moderador', 'mod', 'suporte', 'reinos', 'aurora', 'sistema', 'staff', 'dev')
    and not exists (
      select 1 from public.characters c where c.nome_lower = lower(trim(p_nome))
    );
$$;

grant execute on function public.nick_disponivel(text) to anon, authenticated;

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

-- C3: Cliente NÃO pode dar UPDATE direto em characters.data; só game-action (service_role) grava.
drop policy if exists "characters_update_own" on public.characters;

create table if not exists public.suspeitas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  character_id uuid references public.characters(id) on delete set null,
  motivo text not null,
  resumo jsonb,
  created_at timestamptz not null default now()
);

alter table public.suspeitas enable row level security;

-- C4: Configurações do usuário sincronizadas na conta
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

create policy "user_settings_own"
  on public.user_settings
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- C5: Amigos, Sussurros e Denúncias
create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_user_id uuid not null references auth.users(id) on delete cascade,
  friend_nick text not null,
  status text not null check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  unique (user_id, friend_user_id)
);

alter table public.friends enable row level security;

create policy "friends_own_read"
  on public.friends for select
  using (auth.uid() = user_id or auth.uid() = friend_user_id);

create policy "friends_own_write"
  on public.friends for all
  using (auth.uid() = user_id or auth.uid() = friend_user_id)
  with check (auth.uid() = user_id or auth.uid() = friend_user_id);

create table if not exists public.whispers (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  sender_nick text not null,
  receiver_user_id uuid not null references auth.users(id) on delete cascade,
  receiver_nick text not null,
  mensagem text not null,
  created_at timestamptz not null default now()
);

alter table public.whispers enable row level security;

create policy "whispers_participants"
  on public.whispers for select
  using (auth.uid() = sender_user_id or auth.uid() = receiver_user_id);

create policy "whispers_insert_sender"
  on public.whispers for insert
  with check (auth.uid() = sender_user_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  target_nick text not null,
  motivo text not null,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "reports_insert_own"
  on public.reports for insert
  with check (auth.uid() = reporter_user_id);

-- C8: Log de trocas diretas entre jogadores
create table if not exists public.trade_logs (
  id uuid primary key default gen_random_uuid(),
  user_a uuid references auth.users(id) on delete set null,
  user_b uuid references auth.users(id) on delete set null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.trade_logs enable row level security;

create policy "trade_logs_participants"
  on public.trade_logs for select
  using (auth.uid() = user_a or auth.uid() = user_b);

-- Usuário só exclui os próprios personagens
create policy "characters_delete_own"
  on public.characters
  for delete
  using (auth.uid() = user_id);

-- =========================================================
-- ETAPA 17: Ranking, Mercado Central, Histórico e RPC Transacional
-- =========================================================

-- Permite leitura pública de ranking (dados não sensíveis via view, exclui suspeita aberta)
create or replace view public.ranking_characters as
select
  c.id,
  c.nome,
  coalesce((c.data->'personagem'->>'nivelBase')::int, 1) as nivel_base,
  coalesce(c.data->'personagem'->>'classe', 'aprendiz') as classe,
  coalesce((
    select count(*)
    from jsonb_object_keys(coalesce(c.data->'personagem'->'albumCartas', '{}'::jsonb))
  ), 0)::int as cartas_encontradas,
  coalesce((c.data->'personagem'->>'renascimentos')::int, 0) as renascimentos,
  coalesce((c.data->'personagem'->>'coroas')::bigint, 0) as coroas,
  coalesce((c.data->'torre'->>'maiorAndar')::int, 0) as torre_andar,
  coalesce((c.data->'raideSemanal'->'rankingSemanal'->0->>'tempoSeg')::int, 999999) as raide_tempo_seg,
  c.data->'personagem'->>'titulo' as titulo,
  coalesce(c.data->'personagem'->'equipamentos', '{}'::jsonb) as equipamentos,
  c.updated_at
from public.characters c
where not exists (
  select 1 from public.suspeitas s
  where s.user_id = c.user_id and s.status = 'aberta'
);

create or replace view public.guild_rankings as
select
  g.id,
  g.name as nome,
  coalesce(sum(coalesce((c.data->'personagem'->>'nivelBase')::int, 1)), 0)::int as nivel_soma,
  count(gm.user_id)::int as membros
from public.guilds g
left join public.guild_members gm on gm.guild_id = g.id
left join public.characters c on c.user_id = gm.user_id
group by g.id, g.name;

create table if not exists public.mailbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null,
  mensagem text not null,
  coroas_anexas bigint not null default 0,
  selos_anexos int not null default 0,
  item_id_anexo text,
  resgatado boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table public.mailbox enable row level security;

create policy "mailbox_select_own"
  on public.mailbox for select
  using (auth.uid() = user_id);

create policy "mailbox_update_own"
  on public.mailbox for update
  using (auth.uid() = user_id);

-- E9: Chefes de Mundo
create table if not exists public.world_bosses (
  id text primary key,
  mapa_id text not null,
  hp_atual bigint not null,
  hp_max bigint not null,
  nasce_em timestamptz not null,
  morto_em timestamptz,
  dano_por_jogador jsonb not null default '{}'::jsonb
);

alter table public.world_bosses enable row level security;

create policy "world_bosses_select_all"
  on public.world_bosses for select
  using (true);

-- E10: Eventos de Mundo
create table if not exists public.world_events (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,
  titulo text not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  parametros jsonb not null default '{}'::jsonb
);

alter table public.world_events enable row level security;

create policy "world_events_select_all"
  on public.world_events for select
  using (true);

create policy "world_events_admin_write"
  on public.world_events for all
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- E12: Cofre da Guilda
create table if not exists public.guild_bank (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null,
  coroas bigint not null default 0,
  item_id text,
  quantidade int not null default 0,
  criado_em timestamptz not null default now()
);

alter table public.guild_bank enable row level security;

create policy "guild_bank_select_members"
  on public.guild_bank for select
  using (
    exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_id and gm.user_id = auth.uid()
    )
  );

-- Listagens do Mercado Central
create table if not exists public.market_listings (
  id uuid primary key default gen_random_uuid(),
  seller_user_id uuid not null references auth.users(id) on delete cascade,
  seller_character_id uuid not null references public.characters(id) on delete cascade,
  seller_name text not null,
  item_id text not null,
  item_name text not null,
  item_data jsonb not null,
  price_coroas bigint not null check (price_coroas > 0),
  refine_level int not null default 0,
  card_count int not null default 0,
  rune_count int not null default 0,
  status text not null default 'active' check (status in ('active', 'sold', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.market_listings enable row level security;

create policy "market_listings_select_all"
  on public.market_listings for select using (true);

create policy "market_listings_insert_own"
  on public.market_listings for insert
  with check (auth.uid() = seller_user_id);

create policy "market_listings_update_own"
  on public.market_listings for update
  using (auth.uid() = seller_user_id);

-- Ofertas de compra (Buy Orders)
create table if not exists public.market_buy_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_user_id uuid not null references auth.users(id) on delete cascade,
  buyer_character_id uuid not null references public.characters(id) on delete cascade,
  buyer_name text not null,
  item_id text not null,
  item_name text not null,
  max_price_coroas bigint not null check (max_price_coroas > 0),
  min_refine int not null default 0,
  status text not null default 'active' check (status in ('active', 'fulfilled', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.market_buy_orders enable row level security;

create policy "market_buy_orders_select_all"
  on public.market_buy_orders for select using (true);

create policy "market_buy_orders_insert_own"
  on public.market_buy_orders for insert
  with check (auth.uid() = buyer_user_id);

create policy "market_buy_orders_update_own"
  on public.market_buy_orders for update
  using (auth.uid() = buyer_user_id);

-- Histórico de preços (7 e 30 dias)
create table if not exists public.market_price_history (
  id uuid primary key default gen_random_uuid(),
  item_id text not null,
  price_coroas bigint not null,
  sold_at timestamptz not null default now()
);

alter table public.market_price_history enable row level security;

create policy "market_price_history_select_all"
  on public.market_price_history for select using (true);

-- Limite diário anti-fraude para contas com menos de 7 dias
create table if not exists public.trade_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  trade_date date not null default current_date,
  trades_count int not null default 0,
  primary key (user_id, trade_date)
);

alter table public.trade_daily_usage enable row level security;

create policy "trade_daily_usage_select_own"
  on public.trade_daily_usage for select using (auth.uid() = user_id);

-- RPC transacional de compra no mercado (taxa de 5% e limite para contas < 7 dias)
create or replace function public.buy_market_listing(
  p_listing_id uuid,
  p_buyer_character_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.market_listings%rowtype;
  v_buyer public.characters%rowtype;
  v_seller public.characters%rowtype;
  v_buyer_created timestamptz;
  v_trades_today int;
  v_buyer_coroas bigint;
  v_seller_coroas bigint;
  v_net_coroas bigint;
  v_buyer_mochila jsonb;
  v_next_uid int;
  v_new_item jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  select * into v_listing
  from public.market_listings
  where id = p_listing_id
  for update;

  if not found or v_listing.status <> 'active' then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Anúncio indisponível.');
  end if;

  if v_listing.seller_user_id = v_uid then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Você não pode comprar o próprio anúncio.');
  end if;

  -- Checa limite diário para contas com menos de 7 dias
  select created_at into v_buyer_created from auth.users where id = v_uid;
  if v_buyer_created > now() - interval '7 days' then
    insert into public.trade_daily_usage (user_id, trade_date, trades_count)
    values (v_uid, current_date, 0)
    on conflict (user_id, trade_date) do nothing;

    select trades_count into v_trades_today
    from public.trade_daily_usage
    where user_id = v_uid and trade_date = current_date
    for update;

    if v_trades_today >= 5 then
      return jsonb_build_object('sucesso', false, 'mensagem', 'Limite diário de 5 compras atingido para contas com menos de 7 dias.');
    end if;

    update public.trade_daily_usage
    set trades_count = trades_count + 1
    where user_id = v_uid and trade_date = current_date;
  end if;

  select * into v_buyer
  from public.characters
  where id = p_buyer_character_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Personagem comprador inválido.');
  end if;

  select * into v_seller
  from public.characters
  where id = v_listing.seller_character_id
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Vendedor não encontrado.');
  end if;

  v_buyer_coroas := coalesce((v_buyer.data->'personagem'->>'coroas')::bigint, 0);
  if v_buyer_coroas < v_listing.price_coroas then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Coroas insuficientes.');
  end if;

  -- Taxa de 5% do mercado (3% VIP)
  if exists (
    select 1 from public.vip_subscriptions vs
    where vs.user_id = v_seller.user_id and vs.expires_at > now()
  ) then
    v_net_coroas := floor(v_listing.price_coroas * 0.97);
  else
    v_net_coroas := floor(v_listing.price_coroas * 0.95);
  end if;
  v_seller_coroas := coalesce((v_seller.data->'personagem'->>'coroas')::bigint, 0);

  v_next_uid := coalesce((v_buyer.data->'personagem'->>'proximoItemUid')::int, 100);
  v_new_item := jsonb_set(v_listing.item_data, '{uid}', to_jsonb(v_next_uid));
  v_buyer_mochila := coalesce(v_buyer.data->'personagem'->'mochila', '[]'::jsonb) || jsonb_build_array(v_new_item);

  update public.characters
  set data = jsonb_set(
      jsonb_set(
        jsonb_set(v_buyer.data, '{personagem,coroas}', to_jsonb(v_buyer_coroas - v_listing.price_coroas)),
        '{personagem,mochila}',
        v_buyer_mochila
      ),
      '{personagem,proximoItemUid}',
      to_jsonb(v_next_uid + 1)
    ),
    updated_at = now()
  where id = v_buyer.id;

  update public.characters
  set data = jsonb_set(v_seller.data, '{personagem,coroas}', to_jsonb(v_seller_coroas + v_net_coroas)),
    updated_at = now()
  where id = v_seller.id;

  update public.market_listings
  set status = 'sold'
  where id = v_listing.id;

  insert into public.market_price_history (item_id, price_coroas, sold_at)
  values (v_listing.item_id, v_listing.price_coroas, now());

  return jsonb_build_object(
    'sucesso', true,
    'mensagem', format('Compra concluída! Taxa de 5%% aplicada ao vendedor (+%s Coroas líquidos).', v_net_coroas)
  );
end;
$$;

-- =========================================================
-- ETAPA 18: Grupos (até 6), Clãs e Chat Realtime
-- =========================================================

create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  leader_user_id uuid not null references auth.users(id) on delete cascade,
  leader_name text not null,
  min_level int not null default 1,
  max_level int not null default 99,
  created_at timestamptz not null default now()
);

create table if not exists public.party_members (
  party_id uuid not null references public.parties(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  character_name text not null,
  nivel_base int not null default 1,
  postura text not null default 'dano' check (postura in ('tanque', 'dano', 'suporte')),
  seguir_lider boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (party_id, user_id)
);

alter table public.parties enable row level security;
alter table public.party_members enable row level security;

create policy "parties_select_all" on public.parties for select using (true);
create policy "parties_insert_own" on public.parties for insert with check (auth.uid() = leader_user_id);
create policy "parties_delete_own" on public.parties for delete using (auth.uid() = leader_user_id);

create policy "party_members_select_all" on public.party_members for select using (true);
create policy "party_members_insert_own" on public.party_members for insert with check (auth.uid() = user_id);
create policy "party_members_delete_own" on public.party_members for delete using (auth.uid() = user_id);

create table if not exists public.guilds (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(nome) between 2 and 24),
  emblema text not null default '★',
  leader_user_id uuid not null references auth.users(id) on delete cascade,
  xp_cla int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.guild_members (
  guild_id uuid not null references public.guilds(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  character_name text not null,
  cargo text not null default 'Membro' check (cargo in ('Líder', 'Oficial', 'Membro')),
  joined_at timestamptz not null default now(),
  primary key (guild_id, user_id)
);

alter table public.guilds enable row level security;
alter table public.guild_members enable row level security;

create policy "guilds_select_all" on public.guilds for select using (true);
create policy "guilds_insert_own" on public.guilds for insert with check (auth.uid() = leader_user_id);

create policy "guild_members_select_all" on public.guild_members for select using (true);
create policy "guild_members_insert_own" on public.guild_members for insert with check (auth.uid() = user_id);
create policy "guild_members_delete_own" on public.guild_members for delete using (auth.uid() = user_id);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  canal text not null check (canal in ('global', 'comercio', 'cla', 'grupo')),
  user_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  mensagem text not null check (char_length(mensagem) between 1 and 240),
  created_at timestamptz not null default now()
);

alter table public.chat_messages enable row level security;

create policy "chat_messages_select_all" on public.chat_messages for select using (true);
create policy "chat_messages_insert_own" on public.chat_messages for insert with check (auth.uid() = user_id);

-- Habilita Realtime na tabela chat_messages
alter publication supabase_realtime add table public.chat_messages;

-- =========================================================
-- ETAPA 19: Assinatura VIP e Pagamentos Mercado Pago
-- =========================================================

create table if not exists public.vip_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.vip_subscriptions enable row level security;

create policy "vip_subscriptions_select_own"
  on public.vip_subscriptions for select
  using (auth.uid() = user_id);

create table if not exists public.vip_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mp_payment_id text unique,
  amount_brl numeric(10, 2) not null default 10.00,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.vip_payments enable row level security;

create policy "vip_payments_select_own"
  on public.vip_payments for select
  using (auth.uid() = user_id);

-- E1: Anti-bot externo, auditoria e moderação (/admin)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);

alter table public.admins enable row level security;

create policy "admins_select_self"
  on public.admins for select
  using (auth.uid() = user_id);

create table if not exists public.suspeitas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid,
  motivo text not null,
  resumo jsonb,
  status text not null default 'aberta',
  criado_em timestamptz not null default now()
);

alter table public.suspeitas enable row level security;

create policy "suspeitas_admin_select"
  on public.suspeitas for select
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy "suspeitas_admin_update"
  on public.suspeitas for update
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid,
  acao text not null,
  payload jsonb not null default '{}'::jsonb,
  ip_hash text,
  criado_em timestamptz not null default now()
);

create index if not exists idx_audit_log_user_time
  on public.audit_log (user_id, criado_em desc);

alter table public.audit_log enable row level security;
-- Apenas service role (e admins via Edge Function / SQL) leem audit_log.

create table if not exists public.account_moderation (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'ok',
  suspenso_ate timestamptz,
  aviso text,
  atualizado_em timestamptz not null default now()
);

alter table public.account_moderation enable row level security;

create policy "moderation_select_own"
  on public.account_moderation for select
  using (auth.uid() = user_id or exists (select 1 from public.admins a where a.user_id = auth.uid()));

create table if not exists public.active_sessions (
  character_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_token text not null,
  ip_hash text,
  atualizado_em timestamptz not null default now()
);

alter table public.active_sessions enable row level security;
