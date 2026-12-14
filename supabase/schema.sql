-- =========================================================
-- Reinos de Aurora — Schema Supabase (Idempotente / C10)
-- Tabelas com INSERT/UPDATE direto permitido ao cliente (RLS):
--   1. chat_messages (INSERT pelo próprio usuário)
--   2. whispers (INSERT pelo remetente)
--   3. reports (INSERT pelo denunciante)
--   4. Presença online via Supabase Realtime Presence (sem tabela)
-- Todas as demais escritas de estado (characters, market_listings,
-- market_buy_orders, mailbox, party_members, guild_members) são
-- feitas exclusivamente via RPCs SECURITY DEFINER ou Edge Functions.
-- =========================================================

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

-- C10: Criação de personagem exclusivamente via RPC criar_personagem
drop policy if exists "characters_insert_own_max_4" on public.characters;

create or replace function public.criar_personagem(
  p_nome text,
  p_visual jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_nome text;
  v_count int;
  v_base text;
  v_cabelo text;
  v_roupa text;
  v_now_ms bigint;
  v_save jsonb;
  v_char_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  v_nome := regexp_replace(trim(coalesce(p_nome, '')), '\s+', ' ', 'g');
  if char_length(v_nome) < 3 or char_length(v_nome) > 16 or v_nome !~ '^[A-Za-zÀ-ÿ0-9 _]{3,16}$' then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Nome inválido (3 a 16 caracteres).');
  end if;

  if not public.nick_disponivel(v_nome) then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Este nome já está em uso ou reservado.');
  end if;

  select count(*) into v_count from public.characters where user_id = v_uid;
  if v_count >= 4 then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Limite máximo de 4 personagens por conta atingido.');
  end if;

  v_base := coalesce(p_visual->>'base', 'Boy');
  if v_base not in ('Boy', 'EggBoy', 'EggGirl', 'Child', 'Eskimo', 'FighterWhite') then
    v_base := 'Boy';
  end if;

  v_cabelo := coalesce(p_visual->>'cabelo', 'padrao');
  if v_cabelo not in ('padrao', 'castanho', 'dourado', 'prata', 'rubro', 'esmeralda') then
    v_cabelo := 'padrao';
  end if;

  v_roupa := coalesce(p_visual->>'roupa', 'padrao');
  if v_roupa not in ('padrao', 'safira', 'carmesim', 'obsidiana', 'floresta', 'ametista') then
    v_roupa := 'padrao';
  end if;

  v_now_ms := floor(extract(epoch from now()) * 1000)::bigint;

  v_save := jsonb_build_object(
    'version', 1,
    'salvoEmMs', v_now_ms,
    'isVip', false,
    'vipExpiresAtMs', null,
    'armazem', '[]'::jsonb,
    'atalhosSkills', '[null,null,null,null,null,null,null,null,null]'::jsonb,
    'tutorialPasso', 0,
    'trilhaMissao', null,
    'missoesConcluidas', '[]'::jsonb,
    'diarioAbates', '{}'::jsonb,
    'chefesDerrotados', '{}'::jsonb,
    'modoDormir', null,
    'correio', '[]'::jsonb,
    'conquistasDesbloqueadas', '[]'::jsonb,
    'personagem', jsonb_build_object(
      'nome', v_nome,
      'classe', 'aprendiz',
      'nivelBase', 1,
      'xpBase', 0,
      'xpBaseProximo', 30,
      'nivelClasse', 1,
      'xpClasse', 0,
      'xpClasseProximo', 30,
      'coroas', 0,
      'hp', 112,
      'sp', 42,
      'atributos', jsonb_build_object('forca', 1, 'agilidade', 1, 'vitalidade', 1, 'inteligencia', 1, 'destreza', 1, 'sorte', 1),
      'pontosAtributoLivres', 48,
      'pontosHabilidadeLivres', 0,
      'habilidadesAprendidas', '{}'::jsonb,
      'provaClasseAtiva', null,
      'slotsDistribuicao', jsonb_build_array(
        jsonb_build_object('id', 1, 'atributos', null, 'salvoEm', null),
        jsonb_build_object('id', 2, 'atributos', null, 'salvoEm', null),
        jsonb_build_object('id', 3, 'atributos', null, 'salvoEm', null),
        jsonb_build_object('id', 4, 'atributos', null, 'salvoEm', null)
      ),
      'mochila', jsonb_build_array(
        jsonb_build_object('uid', 1, 'itemId', 'pocao-hp-menor', 'nome', 'Poção Menor de HP', 'tipo', 'consumivel', 'raridade', 'comum', 'quantidade', 15, 'nivelRefino', 0, 'slotsCartas', 0, 'cartasEncaixadas', '[]'::jsonb, 'peso', 1, 'bonus', '{}'::jsonb),
        jsonb_build_object('uid', 2, 'itemId', 'pocao-sp-menor', 'nome', 'Poção Menor de SP', 'tipo', 'consumivel', 'raridade', 'comum', 'quantidade', 5, 'nivelRefino', 0, 'slotsCartas', 0, 'cartasEncaixadas', '[]'::jsonb, 'peso', 1, 'bonus', '{}'::jsonb)
      ),
      'equipamentos', jsonb_build_object('arma', null, 'escudo', null, 'cabeca', null, 'armadura', null, 'capa', null, 'botas', null, 'acessorio1', null, 'acessorio2', null),
      'proximoItemUid', 3,
      'cartasLivres', '{}'::jsonb,
      'albumCartas', '{}'::jsonb,
      'abatesSemCarta', '{}'::jsonb,
      'renascimentos', 0,
      'almasEstelares', 0,
      'transcendido', false,
      'selosCaca', 0,
      'titulo', null,
      'buffsTemporarios', '{}'::jsonb,
      'visualAprendizId', v_base,
      'paletaCabelo', v_cabelo,
      'paletaRoupa', v_roupa
    ),
    'estadoCaca', jsonb_build_object(
      'seed', 133742,
      'proximoUid', 1,
      'mapaAtualId', 'campos-de-aurora',
      'emCidade', true,
      'cacando', false,
      'sentado', false,
      'jogadorX', 456,
      'jogadorY', 296,
      'jogadorAnteriorX', 456,
      'jogadorAnteriorY', 296,
      'jogadorAndando', false,
      'caminhoJogador', '[]'::jsonb,
      'acumuladorMovJogadorMs', 0,
      'velocidadeJogadorMsPorCelula', 150,
      'alvoMonstroUid', null,
      'alvoLootUid', null,
      'monstrosNoMapa', '[]'::jsonb,
      'lootsNoChao', '[]'::jsonb,
      'ticksRecuperacaoRestantes', 0,
      'ticksReabastecendoCidade', 0,
      'monstrosComunsMortos', 0,
      'totalAbates', 0,
      'pocoesHp', 15,
      'pocoesSp', 5,
      'pesoAtual', 20,
      'pesoMaximo', 200,
      'acumuladorAtaqueJogador', 0,
      'tickAtual', 0,
      'recargaHabilidades', '{}'::jsonb,
      'acaoAtualBot', 'Controle manual (na cidade)',
      'destaqueCarta', null,
      'eventosVisuais', '[]'::jsonb,
      'ultimoAtaqueTick', -100,
      'ultimoAlvoX', 456,
      'ultimoAlvoY', 296,
      'contadoresSessao', jsonb_build_object('abates', 0, 'pocoesHpUsadas', 0, 'pocoesSpUsadas', 0, 'itensColetados', 0, 'idasCidade', 0),
      'abatesPorMapa', '{}'::jsonb,
      'avisoChefe', null,
      'chefesDerrotados', '{}'::jsonb,
      'logCombate', jsonb_build_array('Você está descansando na cidade inicial.'),
      'itensColetados', '{}'::jsonb
    ),
    'configBot', jsonb_build_object(
      'ligado', false,
      'monstrosAlvoIds', '[]'::jsonb,
      'modoAtaque', 'habilidades_e_basico',
      'rotacaoHabilidades', '[]'::jsonb,
      'reservaSpBuffPercent', 30,
      'usarPocaoHpPercent', 50,
      'usarPocaoSpPercent', 30,
      'sentarAbaixoHpPercent', 25,
      'coletarItens', true,
      'raioColeta', 180,
      'itensIgnorados', '[]'::jsonb,
      'ignorarMateriaisComuns', false,
      'voltarCidadePesoPercent', 85,
      'reabastecerSemPocoes', true
    ),
    'analise', jsonb_build_object(
      'sessaoAtual', null,
      'historico', '[]'::jsonb,
      'amostras10Min', '[]'::jsonb
    )
  );

  insert into public.characters (user_id, nome, data)
  values (v_uid, v_nome, v_save)
  returning id into v_char_id;

  return jsonb_build_object(
    'sucesso', true,
    'id', v_char_id,
    'save', v_save,
    'mensagem', format('Personagem "%s" criado com sucesso!', v_nome)
  );
end;
$$;

grant execute on function public.criar_personagem(text, jsonb) to authenticated;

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

-- C10: Cliente não atualiza correio diretamente; usa RPC resgatar_correio.
drop policy if exists "mailbox_update_own" on public.mailbox;

create or replace function public.resgatar_correio(
  p_mail_id uuid,
  p_character_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_mail public.mailbox%rowtype;
  v_char public.characters%rowtype;
  v_coroas bigint;
  v_selos int;
  v_next_uid int;
  v_mochila jsonb;
  v_data jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  select * into v_mail
  from public.mailbox
  where id = p_mail_id and user_id = v_uid
  for update;

  if not found or v_mail.resgatado then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Mensagem indisponível ou já resgatada.');
  end if;

  select * into v_char
  from public.characters
  where id = p_character_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Personagem inválido.');
  end if;

  v_coroas := coalesce((v_char.data->'personagem'->>'coroas')::bigint, 0) + coalesce(v_mail.coroas_anexas, 0);
  v_selos := coalesce((v_char.data->'personagem'->>'selosCaca')::int, 0) + coalesce(v_mail.selos_anexos, 0);
  v_next_uid := coalesce((v_char.data->'personagem'->>'proximoItemUid')::int, 100);
  v_mochila := coalesce(v_char.data->'personagem'->'mochila', '[]'::jsonb);

  if v_mail.item_id_anexo is not null and v_mail.item_id_anexo <> '' then
    v_mochila := v_mochila || jsonb_build_array(
      jsonb_build_object(
        'uid', v_next_uid,
        'itemId', v_mail.item_id_anexo,
        'nome', v_mail.item_id_anexo,
        'tipo', 'material',
        'raridade', 'comum',
        'quantidade', 1,
        'nivelRefino', 0,
        'slotsCartas', 0,
        'cartasEncaixadas', '[]'::jsonb,
        'peso', 1,
        'bonus', '{}'::jsonb
      )
    );
    v_next_uid := v_next_uid + 1;
  end if;

  v_data := jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(v_char.data, '{personagem,coroas}', to_jsonb(v_coroas)),
        '{personagem,selosCaca}',
        to_jsonb(v_selos)
      ),
      '{personagem,mochila}',
      v_mochila
    ),
    '{personagem,proximoItemUid}',
    to_jsonb(v_next_uid)
  );

  update public.mailbox set resgatado = true where id = v_mail.id;
  update public.characters set data = v_data, updated_at = now() where id = v_char.id;

  return jsonb_build_object(
    'sucesso', true,
    'save', v_data,
    'mensagem', 'Recompensa do correio resgatada!'
  );
end;
$$;

grant execute on function public.resgatar_correio(uuid, uuid) to authenticated;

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

-- C10: Mercado sem escrita direta do cliente; apenas RPCs SECURITY DEFINER.
drop policy if exists "market_listings_insert_own" on public.market_listings;
drop policy if exists "market_listings_update_own" on public.market_listings;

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

drop policy if exists "market_buy_orders_insert_own" on public.market_buy_orders;
drop policy if exists "market_buy_orders_update_own" on public.market_buy_orders;

create or replace function public.criar_anuncio(
  p_character_id uuid,
  p_item_uid int,
  p_preco bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_char public.characters%rowtype;
  v_mochila jsonb;
  v_nova_mochila jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_item jsonb := null;
  v_qty int;
  v_taxa bigint;
  v_coroas bigint;
  v_data jsonb;
  v_listing_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;
  if p_preco is null or p_preco <= 0 then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Preço inválido.');
  end if;

  select * into v_char
  from public.characters
  where id = p_character_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Personagem inválido.');
  end if;

  v_taxa := greatest(1, floor(p_preco * 0.01))::bigint;
  v_coroas := coalesce((v_char.data->'personagem'->>'coroas')::bigint, 0);
  if v_coroas < v_taxa then
    return jsonb_build_object('sucesso', false, 'mensagem', format('Taxa de anúncio (1%%) custa %s Coroas.', v_taxa));
  end if;

  v_mochila := coalesce(v_char.data->'personagem'->'mochila', '[]'::jsonb);
  for v_elem in select * from jsonb_array_elements(v_mochila) loop
    if v_item is null and coalesce((v_elem->>'uid')::int, -1) = p_item_uid then
      v_item := v_elem;
      v_qty := coalesce((v_elem->>'quantidade')::int, 1);
      if v_qty > 1 then
        v_nova_mochila := v_nova_mochila || jsonb_build_array(jsonb_set(v_elem, '{quantidade}', to_jsonb(v_qty - 1)));
      end if;
    else
      v_nova_mochila := v_nova_mochila || jsonb_build_array(v_elem);
    end if;
  end loop;

  if v_item is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Item não encontrado na mochila.');
  end if;

  v_item := jsonb_set(v_item, '{quantidade}', '1'::jsonb);

  v_data := jsonb_set(
    jsonb_set(v_char.data, '{personagem,coroas}', to_jsonb(v_coroas - v_taxa)),
    '{personagem,mochila}',
    v_nova_mochila
  );

  insert into public.market_listings (
    seller_user_id,
    seller_character_id,
    seller_name,
    item_id,
    item_name,
    item_data,
    price_coroas,
    refine_level,
    card_count,
    rune_count,
    status
  ) values (
    v_uid,
    v_char.id,
    v_char.nome,
    coalesce(v_item->>'itemId', ''),
    coalesce(v_item->>'nome', v_item->>'itemId', 'Item'),
    v_item,
    p_preco,
    coalesce((v_item->>'nivelRefino')::int, 0),
    coalesce(jsonb_array_length(v_item->'cartasEncaixadas'), 0),
    coalesce(jsonb_array_length(v_item->'runas'), 0),
    'active'
  ) returning id into v_listing_id;

  update public.characters set data = v_data, updated_at = now() where id = v_char.id;

  return jsonb_build_object(
    'sucesso', true,
    'listing_id', v_listing_id,
    'save', v_data,
    'mensagem', format('%s anunciado por %s Coroas!', coalesce(v_item->>'nome', 'Item'), p_preco)
  );
end;
$$;

create or replace function public.cancelar_anuncio(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.market_listings%rowtype;
  v_char public.characters%rowtype;
  v_next_uid int;
  v_new_item jsonb;
  v_mochila jsonb;
  v_data jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  select * into v_listing
  from public.market_listings
  where id = p_listing_id and seller_user_id = v_uid
  for update;

  if not found or v_listing.status <> 'active' then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Anúncio indisponível para cancelamento.');
  end if;

  select * into v_char
  from public.characters
  where id = v_listing.seller_character_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Personagem vendedor não encontrado.');
  end if;

  v_next_uid := coalesce((v_char.data->'personagem'->>'proximoItemUid')::int, 100);
  v_new_item := jsonb_set(v_listing.item_data, '{uid}', to_jsonb(v_next_uid));
  v_mochila := coalesce(v_char.data->'personagem'->'mochila', '[]'::jsonb) || jsonb_build_array(v_new_item);

  v_data := jsonb_set(
    jsonb_set(v_char.data, '{personagem,mochila}', v_mochila),
    '{personagem,proximoItemUid}',
    to_jsonb(v_next_uid + 1)
  );

  update public.market_listings set status = 'cancelled' where id = v_listing.id;
  update public.characters set data = v_data, updated_at = now() where id = v_char.id;

  return jsonb_build_object(
    'sucesso', true,
    'save', v_data,
    'mensagem', 'Anúncio cancelado e item devolvido à mochila.'
  );
end;
$$;

create or replace function public.criar_ordem_compra(
  p_character_id uuid,
  p_item_id text,
  p_item_name text,
  p_max_price bigint,
  p_min_refine int default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_char public.characters%rowtype;
  v_coroas bigint;
  v_data jsonb;
  v_order_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;
  if p_max_price is null or p_max_price <= 0 then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Preço máximo inválido.');
  end if;

  select * into v_char
  from public.characters
  where id = p_character_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Personagem inválido.');
  end if;

  v_coroas := coalesce((v_char.data->'personagem'->>'coroas')::bigint, 0);
  if v_coroas < p_max_price then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Coroas insuficientes para reservar na ordem de compra.');
  end if;

  v_data := jsonb_set(v_char.data, '{personagem,coroas}', to_jsonb(v_coroas - p_max_price));

  insert into public.market_buy_orders (
    buyer_user_id,
    buyer_character_id,
    buyer_name,
    item_id,
    item_name,
    max_price_coroas,
    min_refine,
    status
  ) values (
    v_uid,
    v_char.id,
    v_char.nome,
    p_item_id,
    p_item_name,
    p_max_price,
    greatest(0, coalesce(p_min_refine, 0)),
    'active'
  ) returning id into v_order_id;

  update public.characters set data = v_data, updated_at = now() where id = v_char.id;

  return jsonb_build_object(
    'sucesso', true,
    'order_id', v_order_id,
    'save', v_data,
    'mensagem', format('Oferta de compra para %s publicada!', p_item_name)
  );
end;
$$;

create or replace function public.cancelar_ordem_compra(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.market_buy_orders%rowtype;
  v_char public.characters%rowtype;
  v_coroas bigint;
  v_data jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  select * into v_order
  from public.market_buy_orders
  where id = p_order_id and buyer_user_id = v_uid
  for update;

  if not found or v_order.status <> 'active' then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Ordem indisponível para cancelamento.');
  end if;

  select * into v_char
  from public.characters
  where id = v_order.buyer_character_id and user_id = v_uid
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Personagem não encontrado.');
  end if;

  v_coroas := coalesce((v_char.data->'personagem'->>'coroas')::bigint, 0) + v_order.max_price_coroas;
  v_data := jsonb_set(v_char.data, '{personagem,coroas}', to_jsonb(v_coroas));

  update public.market_buy_orders set status = 'cancelled' where id = v_order.id;
  update public.characters set data = v_data, updated_at = now() where id = v_char.id;

  return jsonb_build_object(
    'sucesso', true,
    'save', v_data,
    'mensagem', format('Ordem cancelada (+%s Coroas devolvidas).', v_order.max_price_coroas)
  );
end;
$$;

grant execute on function public.criar_anuncio(uuid, int, bigint) to authenticated;
grant execute on function public.cancelar_anuncio(uuid) to authenticated;
grant execute on function public.criar_ordem_compra(uuid, text, text, bigint, int) to authenticated;
grant execute on function public.cancelar_ordem_compra(uuid) to authenticated;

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
-- C10: Entrada em grupo/guilda apenas via convite + RPCs aceitar_convite_grupo / aceitar_convite_guilda.
drop policy if exists "party_members_insert_own" on public.party_members;

create table if not exists public.party_invites (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  inviter_user_id uuid not null references auth.users(id) on delete cascade,
  invited_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (party_id, invited_user_id)
);

alter table public.party_invites enable row level security;

drop policy if exists "party_invites_select_own" on public.party_invites;
create policy "party_invites_select_own"
  on public.party_invites for select
  using (auth.uid() = invited_user_id or auth.uid() = inviter_user_id);

drop policy if exists "party_invites_insert_member" on public.party_invites;
create policy "party_invites_insert_member"
  on public.party_invites for insert
  with check (
    auth.uid() = inviter_user_id
    and exists (
      select 1 from public.party_members pm
      where pm.party_id = party_invites.party_id and pm.user_id = auth.uid()
    )
  );

create or replace function public.criar_grupo(
  p_leader_name text,
  p_nivel_base int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_min_lv int := greatest(1, coalesce(p_nivel_base, 1) - 15);
  v_max_lv int := least(99, coalesce(p_nivel_base, 1) + 15);
  v_party_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  insert into public.parties (leader_user_id, leader_name, min_level, max_level)
  values (v_uid, p_leader_name, v_min_lv, v_max_lv)
  returning id into v_party_id;

  insert into public.party_members (party_id, user_id, character_name, nivel_base, postura, seguir_lider)
  values (v_party_id, v_uid, p_leader_name, greatest(1, coalesce(p_nivel_base, 1)), 'dano', true);

  return jsonb_build_object(
    'sucesso', true,
    'party_id', v_party_id,
    'mensagem', format('Grupo criado (Nv. %s–%s).', v_min_lv, v_max_lv)
  );
end;
$$;

create or replace function public.aceitar_convite_grupo(
  p_invite_id uuid,
  p_character_name text,
  p_nivel_base int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.party_invites%rowtype;
  v_party public.parties%rowtype;
  v_count int;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  select * into v_inv
  from public.party_invites
  where id = p_invite_id and invited_user_id = v_uid and status = 'pending'
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Convite de grupo inválido ou expirado.');
  end if;

  select * into v_party from public.parties where id = v_inv.party_id for update;
  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Grupo não encontrado.');
  end if;

  select count(*) into v_count from public.party_members where party_id = v_party.id;
  if v_count >= 6 then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Grupo lotado (máximo 6 jogadores).');
  end if;

  insert into public.party_members (party_id, user_id, character_name, nivel_base)
  values (v_party.id, v_uid, p_character_name, greatest(1, coalesce(p_nivel_base, 1)))
  on conflict (party_id, user_id) do nothing;

  update public.party_invites set status = 'accepted' where id = v_inv.id;

  return jsonb_build_object('sucesso', true, 'mensagem', format('Entrou no grupo de %s!', v_party.leader_name));
end;
$$;

grant execute on function public.criar_grupo(text, int) to authenticated;
grant execute on function public.aceitar_convite_grupo(uuid, text, int) to authenticated;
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
drop policy if exists "guild_members_insert_own" on public.guild_members;

create table if not exists public.guild_invites (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  inviter_user_id uuid not null references auth.users(id) on delete cascade,
  invited_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (guild_id, invited_user_id)
);

alter table public.guild_invites enable row level security;

drop policy if exists "guild_invites_select_own" on public.guild_invites;
create policy "guild_invites_select_own"
  on public.guild_invites for select
  using (auth.uid() = invited_user_id or auth.uid() = inviter_user_id);

drop policy if exists "guild_invites_insert_officer" on public.guild_invites;
create policy "guild_invites_insert_officer"
  on public.guild_invites for insert
  with check (
    auth.uid() = inviter_user_id
    and exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_invites.guild_id
        and gm.user_id = auth.uid()
        and gm.cargo in ('Líder', 'Oficial')
    )
  );

create or replace function public.criar_cla(
  p_nome text,
  p_emblema text,
  p_character_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_nome text := trim(coalesce(p_nome, ''));
  v_guild_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;
  if char_length(v_nome) < 2 or char_length(v_nome) > 24 then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Nome de clã inválido (2 a 24 caracteres).');
  end if;

  insert into public.guilds (nome, emblema, leader_user_id)
  values (v_nome, coalesce(nullif(trim(p_emblema), ''), '★'), v_uid)
  returning id into v_guild_id;

  insert into public.guild_members (guild_id, user_id, character_name, cargo)
  values (v_guild_id, v_uid, p_character_name, 'Líder');

  return jsonb_build_object(
    'sucesso', true,
    'guild_id', v_guild_id,
    'mensagem', format('Clã "%s" fundado!', v_nome)
  );
end;
$$;

create or replace function public.aceitar_convite_guilda(
  p_invite_id uuid,
  p_character_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.guild_invites%rowtype;
  v_guild public.guilds%rowtype;
  v_count int;
begin
  if v_uid is null then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Não autenticado.');
  end if;

  select * into v_inv
  from public.guild_invites
  where id = p_invite_id and invited_user_id = v_uid and status = 'pending'
  for update;

  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Convite de clã inválido ou expirado.');
  end if;

  select * into v_guild from public.guilds where id = v_inv.guild_id for update;
  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Clã não encontrado.');
  end if;

  select count(*) into v_count from public.guild_members where guild_id = v_guild.id;
  if v_count >= 30 then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Clã lotado (máximo 30 membros).');
  end if;

  insert into public.guild_members (guild_id, user_id, character_name, cargo)
  values (v_guild.id, v_uid, p_character_name, 'Membro')
  on conflict (guild_id, user_id) do nothing;

  update public.guild_invites set status = 'accepted' where id = v_inv.id;

  return jsonb_build_object('sucesso', true, 'mensagem', format('Entrou no clã %s!', v_guild.nome));
end;
$$;

grant execute on function public.criar_cla(text, text, text) to authenticated;
grant execute on function public.aceitar_convite_guilda(uuid, text) to authenticated;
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

-- C10: RPC de reversão de transação para admins (/admin)
create or replace function public.reverter_transacao_audit(p_audit_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_audit public.audit_log%rowtype;
begin
  if v_uid is null or not exists (select 1 from public.admins a where a.user_id = v_uid) then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Acesso restrito a administradores.');
  end if;

  select * into v_audit from public.audit_log where id = p_audit_id;
  if not found then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Registro de auditoria não encontrado.');
  end if;

  if v_audit.acao not in ('troca', 'mercado') then
    return jsonb_build_object('sucesso', false, 'mensagem', 'Apenas transações de troca ou mercado podem ser revertidas.');
  end if;

  insert into public.audit_log (user_id, character_id, acao, payload)
  values (
    v_audit.user_id,
    v_audit.character_id,
    'reverter_transacao',
    jsonb_build_object(
      'audit_id_alvo', p_audit_id,
      'acao_original', v_audit.acao,
      'admin_user_id', v_uid
    )
  );

  return jsonb_build_object('sucesso', true, 'mensagem', 'Reversão registrada na auditoria.');
end;
$$;

grant execute on function public.reverter_transacao_audit(uuid) to authenticated;
