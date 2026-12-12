import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
import { migrarSave, type SaveJogo } from '../game/save';
import type { EquipamentosPersonagem, ItemNaMochila } from '../game/types';

export interface EntradaRanking {
  id: string;
  nome: string;
  nivel_base: number;
  classe: string;
  cartas_encontradas: number;
  renascimentos: number;
  equipamentos: EquipamentosPersonagem;
}

export interface AnuncioMercado {
  id: string;
  seller_name: string;
  item_id: string;
  item_name: string;
  item_data: ItemNaMochila;
  price_coroas: number;
  refine_level: number;
  card_count: number;
  rune_count: number;
  created_at: string;
}

export interface OfertaCompraMercado {
  id: string;
  buyer_name: string;
  item_id: string;
  item_name: string;
  max_price_coroas: number;
  min_refine: number;
  created_at: string;
}

export interface RegistroHistoricoPreco {
  price_coroas: number;
  sold_at: string;
}

export interface PersonagemNuvem {
  id: string;
  user_id: string;
  nome: string;
  data: SaveJogo;
  updated_at: string;
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

let cliente: SupabaseClient | null = null;

export function supabaseConfigurado(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function obterSupabase(): SupabaseClient | null {
  if (!supabaseConfigurado()) return null;
  if (!cliente) {
    cliente = createClient(supabaseUrl, supabaseAnonKey);
  }
  return cliente;
}

export async function obterUsuarioAtual(): Promise<User | null> {
  const sb = obterSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function entrarComEmail(
  email: string,
  password: string
): Promise<{ sucesso: boolean; mensagem: string; user: User | null }> {
  const sb = obterSupabase();
  if (!sb) {
    return {
      sucesso: false,
      mensagem: 'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.',
      user: null,
    };
  }
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    return { sucesso: false, mensagem: error.message, user: null };
  }
  return {
    sucesso: true,
    mensagem: 'Login realizado com sucesso.',
    user: data.user,
  };
}

export async function cadastrarComEmail(
  email: string,
  password: string
): Promise<{ sucesso: boolean; mensagem: string; user: User | null }> {
  const sb = obterSupabase();
  if (!sb) {
    return {
      sucesso: false,
      mensagem: 'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.',
      user: null,
    };
  }
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) {
    return { sucesso: false, mensagem: error.message, user: null };
  }
  return {
    sucesso: true,
    mensagem: 'Conta criada! Verifique seu e-mail se a confirmação estiver ativa.',
    user: data.user,
  };
}

export async function entrarComoConvidado(): Promise<{
  sucesso: boolean;
  mensagem: string;
  user: User | null;
}> {
  const sb = obterSupabase();
  if (!sb) {
    return {
      sucesso: false,
      mensagem: 'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.',
      user: null,
    };
  }
  const { data, error } = await sb.auth.signInAnonymously();
  if (error) {
    return { sucesso: false, mensagem: error.message, user: null };
  }
  return {
    sucesso: true,
    mensagem: 'Conectado como convidado. Você pode vincular um e-mail depois.',
    user: data.user,
  };
}

export async function vincularConvidadoComEmail(
  email: string,
  password: string
): Promise<{ sucesso: boolean; mensagem: string; user: User | null }> {
  const sb = obterSupabase();
  if (!sb) {
    return {
      sucesso: false,
      mensagem: 'Supabase não configurado no .env.',
      user: null,
    };
  }
  const { data, error } = await sb.auth.updateUser({ email, password });
  if (error) {
    return { sucesso: false, mensagem: error.message, user: null };
  }
  return {
    sucesso: true,
    mensagem: 'Conta vinculada com e-mail e senha!',
    user: data.user,
  };
}

export async function sairDaConta(): Promise<void> {
  const sb = obterSupabase();
  if (!sb) return;
  await sb.auth.signOut();
}

export async function listarPersonagensNuvem(): Promise<{
  sucesso: boolean;
  itens: PersonagemNuvem[];
  mensagem: string;
}> {
  const sb = obterSupabase();
  if (!sb) {
    return { sucesso: false, itens: [], mensagem: 'Supabase não configurado.' };
  }

  const { data, error } = await sb
    .from('characters')
    .select('id, user_id, nome, data, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    return { sucesso: false, itens: [], mensagem: error.message };
  }

  const itens: PersonagemNuvem[] = [];
  for (const row of data ?? []) {
    const migrado = migrarSave(row.data);
    if (!migrado) continue;
    itens.push({
      id: String(row.id),
      user_id: String(row.user_id),
      nome: String(row.nome),
      data: migrado,
      updated_at: String(row.updated_at),
    });
  }

  return { sucesso: true, itens, mensagem: 'Personagens carregados.' };
}

export async function criarPersonagemNuvem(
  save: SaveJogo
): Promise<{ sucesso: boolean; id: string | null; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return {
      sucesso: false,
      id: null,
      mensagem: 'Faça login antes de salvar na nuvem.',
    };
  }

  const lista = await listarPersonagensNuvem();
  if (lista.itens.length >= 4) {
    return {
      sucesso: false,
      id: null,
      mensagem: 'Limite máximo de 4 personagens por conta atingido.',
    };
  }

  const { data, error } = await sb
    .from('characters')
    .insert({
      user_id: user.id,
      nome: save.personagem.nome,
      data: save,
      updated_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) {
    return { sucesso: false, id: null, mensagem: error.message };
  }

  return {
    sucesso: true,
    id: String(data.id),
    mensagem: `Personagem "${save.personagem.nome}" salvo na nuvem!`,
  };
}

export async function sincronizarPersonagemNuvem(
  characterId: string,
  save: SaveJogo
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) {
    return { sucesso: false, mensagem: 'Supabase não configurado.' };
  }

  const { error } = await sb
    .from('characters')
    .update({
      nome: save.personagem.nome,
      data: save,
      updated_at: new Date().toISOString(),
    })
    .eq('id', characterId);

  if (error) {
    return { sucesso: false, mensagem: error.message };
  }
  return { sucesso: true, mensagem: 'Sincronizado com a nuvem.' };
}

export async function excluirPersonagemNuvem(
  characterId: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) {
    return { sucesso: false, mensagem: 'Supabase não configurado.' };
  }
  const { error } = await sb.from('characters').delete().eq('id', characterId);
  if (error) {
    return { sucesso: false, mensagem: error.message };
  }
  return { sucesso: true, mensagem: 'Personagem removido da nuvem.' };
}

export async function enviarAcaoServidor(
  characterId: string,
  acao: AcaoJogo
): Promise<RespostaAcaoServidor | null> {
  const sb = obterSupabase();
  if (!sb) return null;

  try {
    const { data, error } = await sb.functions.invoke('game-action', {
      body: { characterId, acao },
    });
    if (error || !data) return null;
    const resp = data as RespostaAcaoServidor;
    if (!resp.save) return null;
    const migrado = migrarSave(resp.save);
    if (!migrado) return null;
    return { ...resp, save: migrado };
  } catch {
    return null;
  }
}

export async function buscarRanking(
  criterio: 'nivel' | 'classe' | 'cartas' | 'renascimentos'
): Promise<EntradaRanking[]> {
  const sb = obterSupabase();
  if (!sb) return [];

  const coluna =
    criterio === 'nivel'
      ? 'nivel_base'
      : criterio === 'classe'
        ? 'classe'
        : criterio === 'cartas'
          ? 'cartas_encontradas'
          : 'renascimentos';

  const { data } = await sb
    .from('ranking_characters')
    .select(
      'id, nome, nivel_base, classe, cartas_encontradas, renascimentos, equipamentos'
    )
    .order(coluna, { ascending: criterio === 'classe' })
    .limit(30);

  return (data ?? []) as EntradaRanking[];
}

export async function listarAnunciosMercado(): Promise<AnuncioMercado[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from('market_listings')
    .select(
      'id, seller_name, item_id, item_name, item_data, price_coroas, refine_level, card_count, rune_count, created_at'
    )
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(50);
  return (data ?? []) as AnuncioMercado[];
}

export async function anunciarItemMercado(
  characterId: string,
  sellerName: string,
  item: ItemNaMochila,
  priceCoroas: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return { sucesso: false, mensagem: 'Faça login na aba Conta para anunciar.' };
  }
  const { error } = await sb.from('market_listings').insert({
    seller_user_id: user.id,
    seller_character_id: characterId,
    seller_name: sellerName,
    item_id: item.itemId,
    item_name: item.nome,
    item_data: item,
    price_coroas: priceCoroas,
    refine_level: item.nivelRefino,
    card_count: item.cartasEncaixadas?.length ?? 0,
    rune_count: 0,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: `${item.nome} anunciado por ${priceCoroas} Coroas!` };
}

export async function comprarAnuncioMercadoRpc(
  listingId: string,
  buyerCharacterId: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };

  const { data, error } = await sb.rpc('buy_market_listing', {
    p_listing_id: listingId,
    p_buyer_character_id: buyerCharacterId,
  });

  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string } | null;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do banco.',
  };
}

export async function listarOfertasCompra(): Promise<OfertaCompraMercado[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from('market_buy_orders')
    .select('id, buyer_name, item_id, item_name, max_price_coroas, min_refine, created_at')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(30);
  return (data ?? []) as OfertaCompraMercado[];
}

export async function criarOfertaCompra(
  characterId: string,
  buyerName: string,
  itemId: string,
  itemName: string,
  maxPriceCoroas: number,
  minRefine: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return { sucesso: false, mensagem: 'Faça login na aba Conta para ofertar.' };
  }
  const { error } = await sb.from('market_buy_orders').insert({
    buyer_user_id: user.id,
    buyer_character_id: characterId,
    buyer_name: buyerName,
    item_id: itemId,
    item_name: itemName,
    max_price_coroas: maxPriceCoroas,
    min_refine: minRefine,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: `Oferta de compra para ${itemName} publicada!` };
}

export async function buscarHistoricoPreco(
  itemId: string,
  dias: 7 | 30
): Promise<RegistroHistoricoPreco[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const desde = new Date(Date.now() - dias * 86400 * 1000).toISOString();
  const { data } = await sb
    .from('market_price_history')
    .select('price_coroas, sold_at')
    .eq('item_id', itemId)
    .gte('sold_at', desde)
    .order('sold_at', { ascending: false })
    .limit(50);
  return (data ?? []) as RegistroHistoricoPreco[];
}
