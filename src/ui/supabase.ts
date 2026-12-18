import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
import type {
  EventoVisualCombate,
  LootNoChao,
  MonstroNoMapa,
} from '../game/combat';
import {
  DIFERENCA_MAX_NIVEL_GRUPO,
  MAX_MEMBROS_GRUPO,
  podeDividirXpGrupo,
  type CanalChat,
} from '../game/chatFilter';
import { migrarSave, type SaveJogo } from '../game/save';
import type { VisualEquipamentoResumo } from '../game/data/items';
import type { EquipamentosPersonagem, ItemNaMochila } from '../game/types';

export interface EntradaRanking {
  id: string;
  nome: string;
  nivel_base: number;
  classe: string;
  cartas_encontradas: number;
  renascimentos: number;
  coroas?: number;
  torre_andar?: number;
  raide_tempo_seg?: number;
  titulo?: string | null;
  equipamentos: EquipamentosPersonagem;
}

export type CriterioRanking =
  | 'nivel'
  | 'riqueza'
  | 'cartas'
  | 'torre'
  | 'masmorras'
  | 'raide'
  | 'guildas';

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

export interface MensagemChatNuvem {
  id: string;
  canal: CanalChat;
  sender_name: string;
  mensagem: string;
  created_at: string;
}

export interface GrupoNuvem {
  id: string;
  leader_name: string;
  min_level: number;
  max_level: number;
  membros_count: number;
}

export interface ClaNuvem {
  id: string;
  nome: string;
  emblema: string;
  xp_cla: number;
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
const realtimeWsUrl = (() => {
  const envUrl =
    (import.meta.env.VITE_REALTIME_WS_URL as string | undefined)?.trim() ?? '';
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined' && window.location.host) {
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isLocal || !supabaseUrl) {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${window.location.host}/ws`;
    }
  }
  return '';
})();

let cliente: SupabaseClient | null = null;

export function supabaseConfigurado(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function realtimeConfigurado(): boolean {
  return Boolean(realtimeWsUrl) || supabaseConfigurado();
}

export function obterSupabase(): SupabaseClient | null {
  if (!supabaseConfigurado()) return null;
  if (!cliente) {
    cliente = createClient(supabaseUrl, supabaseAnonKey);
  }
  return cliente;
}

export function traduzirErroAuth(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid_credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (m.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar.';
  }
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'Este e-mail já está cadastrado.';
  }
  if (m.includes('password should be at least') || m.includes('weak password')) {
    return 'A senha é muito fraca. Use pelo menos 8 caracteres.';
  }
  if (m.includes('unable to validate email address') || m.includes('invalid email')) {
    return 'Digite um e-mail válido.';
  }
  if (m.includes('rate limit') || m.includes('too many requests') || m.includes('for security purposes')) {
    return 'Muitas tentativas seguidas. Aguarde um minuto e tente novamente.';
  }
  if (m.includes('same password') || m.includes('different from the old password')) {
    return 'A nova senha precisa ser diferente da atual.';
  }
  if (m.includes('anonymous sign-ins are disabled')) {
    return 'O modo visitante online está desativado no servidor.';
  }
  if (m.includes('network') || m.includes('fetch')) {
    return 'Erro de conexão. Verifique sua internet e tente novamente.';
  }
  return mensagem;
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
    return { sucesso: false, mensagem: traduzirErroAuth(error.message), user: null };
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
): Promise<{
  sucesso: boolean;
  mensagem: string;
  user: User | null;
  requerConfirmacao: boolean;
}> {
  const sb = obterSupabase();
  if (!sb) {
    return {
      sucesso: false,
      mensagem: 'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.',
      user: null,
      requerConfirmacao: false,
    };
  }
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) {
    return {
      sucesso: false,
      mensagem: traduzirErroAuth(error.message),
      user: null,
      requerConfirmacao: false,
    };
  }
  const requerConfirmacao = Boolean(data.user && !data.session);
  return {
    sucesso: true,
    mensagem: requerConfirmacao
      ? 'Conta criada! Confira seu e-mail para ativar sua conta.'
      : 'Conta criada com sucesso!',
    user: data.user,
    requerConfirmacao,
  };
}

export async function reenviarConfirmacaoEmail(
  email: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) {
    return { sucesso: false, mensagem: 'Supabase não configurado no .env.' };
  }
  const { error } = await sb.auth.resend({
    type: 'signup',
    email: email.trim(),
  });
  if (error) {
    return { sucesso: false, mensagem: traduzirErroAuth(error.message) };
  }
  return {
    sucesso: true,
    mensagem: 'E-mail de confirmação reenviado! Verifique sua caixa de entrada.',
  };
}

export async function solicitarResetSenha(
  email: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) {
    return { sucesso: false, mensagem: 'Supabase não configurado no .env.' };
  }
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/?reset=1` : undefined;
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) {
    return { sucesso: false, mensagem: traduzirErroAuth(error.message) };
  }
  return {
    sucesso: true,
    mensagem: 'Enviamos um link de recuperação para o seu e-mail.',
  };
}

export async function atualizarSenhaReset(
  novaSenha: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { error } = await sb.auth.updateUser({ password: novaSenha });
  if (error) return { sucesso: false, mensagem: traduzirErroAuth(error.message) };
  return { sucesso: true, mensagem: 'Nova senha definida com sucesso!' };
}

export async function entrarComGoogle(): Promise<{
  sucesso: boolean;
  mensagem: string;
}> {
  const sb = obterSupabase();
  if (!sb) {
    return { sucesso: false, mensagem: 'Supabase não configurado no .env.' };
  }
  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) {
    return { sucesso: false, mensagem: traduzirErroAuth(error.message) };
  }
  return { sucesso: true, mensagem: 'Redirecionando para o Google...' };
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
    return { sucesso: false, mensagem: traduzirErroAuth(error.message), user: null };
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
    return { sucesso: false, mensagem: traduzirErroAuth(error.message), user: null };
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

export async function carregarConfiguracoesNuvem(): Promise<Record<string, unknown> | null> {
  const sb = obterSupabase();
  if (!sb) return null;
  const user = await obterUsuarioAtual();
  if (!user) return null;
  const { data, error } = await sb
    .from('user_settings')
    .select('data')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error || !data) return null;
  return (data.data as Record<string, unknown>) ?? null;
}

export async function salvarConfiguracoesNuvem(
  cfg: Record<string, unknown>
): Promise<boolean> {
  const sb = obterSupabase();
  if (!sb) return false;
  const user = await obterUsuarioAtual();
  if (!user) return false;
  const { error } = await sb.from('user_settings').upsert({
    user_id: user.id,
    data: cfg,
    updated_at: new Date().toISOString(),
  });
  return !error;
}

export async function alterarSenhaNuvem(
  novaSenha: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { error } = await sb.auth.updateUser({ password: novaSenha });
  if (error) return { sucesso: false, mensagem: traduzirErroAuth(error.message) };
  return { sucesso: true, mensagem: 'Senha atualizada com sucesso.' };
}

export async function excluirContaEDadosNuvem(): Promise<{
  sucesso: boolean;
  mensagem: string;
}> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const user = await obterUsuarioAtual();
  if (!user) return { sucesso: false, mensagem: 'Você não está logado.' };
  await sb.from('characters').delete().eq('user_id', user.id);
  await sb.from('user_settings').delete().eq('user_id', user.id);
  await sb.auth.signOut();
  return {
    sucesso: true,
    mensagem: 'Personagens, configurações e sessão removidos.',
  };
}

export async function verificarNickDisponivelNuvem(
  nome: string
): Promise<boolean | null> {
  const sb = obterSupabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc('nick_disponivel', {
    p_nome: nome.trim(),
  });
  if (error) return null;
  return Boolean(data);
}

export async function sugerirNicksLivresNuvem(
  candidatos: string[]
): Promise<string[]> {
  if (!obterSupabase()) return candidatos;
  const livres: string[] = [];
  for (const cand of candidatos) {
    const ok = await verificarNickDisponivelNuvem(cand);
    if (ok) livres.push(cand);
  }
  return livres.length > 0 ? livres : candidatos;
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
): Promise<{
  sucesso: boolean;
  id: string | null;
  saveServidor?: SaveJogo;
  mensagem: string;
}> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return {
      sucesso: false,
      id: null,
      mensagem: 'Faça login antes de salvar na nuvem.',
    };
  }

  const { data, error } = await sb.rpc('criar_personagem', {
    p_nome: save.personagem.nome,
    p_visual: {
      base: save.personagem.visualAprendizId ?? 'Boy',
      cabelo: save.personagem.paletaCabelo ?? 'padrao',
      roupa: save.personagem.paletaRoupa ?? 'padrao',
    },
  });

  if (error) {
    return { sucesso: false, id: null, mensagem: error.message };
  }

  const res = data as {
    sucesso?: boolean;
    id?: string;
    save?: unknown;
    mensagem?: string;
  } | null;

  if (!res?.sucesso || !res.id) {
    return {
      sucesso: false,
      id: null,
      mensagem: res?.mensagem ?? 'Erro ao criar personagem no servidor.',
    };
  }

  const saveServidor = res.save ? migrarSave(res.save) ?? undefined : undefined;
  return {
    sucesso: true,
    id: String(res.id),
    saveServidor,
    mensagem:
      res.mensagem ?? `Personagem "${save.personagem.nome}" salvo na nuvem!`,
  };
}

export async function sincronizarPersonagemNuvem(
  characterId: string,
  _save: SaveJogo,
  resumo?: import('../game/actions').ResumoSincronizacao
): Promise<{ sucesso: boolean; mensagem: string; saveServidor?: SaveJogo }> {
  const resp = await enviarAcaoServidor(characterId, {
    tipo: 'sincronizar',
    resumo,
  });
  if (!resp) {
    return { sucesso: false, mensagem: 'Falha ao sincronizar com o servidor.' };
  }
  return {
    sucesso: resp.sucesso,
    mensagem: resp.mensagem,
    saveServidor: resp.save,
  };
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
  criterio: CriterioRanking,
  classeFiltro = 'todas'
): Promise<EntradaRanking[]> {
  const sb = obterSupabase();
  if (!sb) return [];

  if (criterio === 'guildas') {
    const { data } = await sb
      .from('guild_rankings')
      .select('id, nome, nivel_soma, membros')
      .order('nivel_soma', { ascending: false })
      .limit(100);
    return (data ?? []).map((g: { id: string; nome: string; nivel_soma: number; membros: number }) => ({
      id: g.id,
      nome: `${g.nome} (${g.membros} membros)`,
      nivel_base: g.nivel_soma,
      classe: 'guilda',
      cartas_encontradas: 0,
      renascimentos: 0,
      equipamentos: {} as EquipamentosPersonagem,
    }));
  }

  const coluna =
    criterio === 'riqueza'
      ? 'coroas'
      : criterio === 'cartas'
        ? 'cartas_encontradas'
        : criterio === 'torre'
          ? 'torre_andar'
          : criterio === 'raide'
            ? 'raide_tempo_seg'
            : 'nivel_base';

  let q = sb
    .from('ranking_characters')
    .select(
      'id, nome, nivel_base, classe, cartas_encontradas, renascimentos, coroas, torre_andar, raide_tempo_seg, titulo, equipamentos'
    );
  if (classeFiltro !== 'todas') {
    q = q.eq('classe', classeFiltro);
  }
  const { data } = await q
    .order(coluna, { ascending: criterio === 'raide' })
    .limit(100);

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
  _sellerName: string,
  item: ItemNaMochila,
  priceCoroas: number
): Promise<{ sucesso: boolean; mensagem: string; saveServidor?: SaveJogo }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return { sucesso: false, mensagem: 'Faça login na aba Conta para anunciar.' };
  }
  const { data, error } = await sb.rpc('criar_anuncio', {
    p_character_id: characterId,
    p_item_uid: item.uid,
    p_preco: priceCoroas,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string; save?: unknown } | null;
  const saveServidor = res?.save ? migrarSave(res.save) ?? undefined : undefined;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
    saveServidor,
  };
}

export async function cancelarAnuncioMercado(
  listingId: string
): Promise<{ sucesso: boolean; mensagem: string; saveServidor?: SaveJogo }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('cancelar_anuncio', {
    p_listing_id: listingId,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string; save?: unknown } | null;
  const saveServidor = res?.save ? migrarSave(res.save) ?? undefined : undefined;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
    saveServidor,
  };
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
  _buyerName: string,
  itemId: string,
  itemName: string,
  maxPriceCoroas: number,
  minRefine: number
): Promise<{ sucesso: boolean; mensagem: string; saveServidor?: SaveJogo }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return { sucesso: false, mensagem: 'Faça login na aba Conta para ofertar.' };
  }
  const { data, error } = await sb.rpc('criar_ordem_compra', {
    p_character_id: characterId,
    p_item_id: itemId,
    p_item_name: itemName,
    p_max_price: maxPriceCoroas,
    p_min_refine: minRefine,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string; save?: unknown } | null;
  const saveServidor = res?.save ? migrarSave(res.save) ?? undefined : undefined;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
    saveServidor,
  };
}

export async function cancelarOfertaCompra(
  orderId: string
): Promise<{ sucesso: boolean; mensagem: string; saveServidor?: SaveJogo }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('cancelar_ordem_compra', {
    p_order_id: orderId,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string; save?: unknown } | null;
  const saveServidor = res?.save ? migrarSave(res.save) ?? undefined : undefined;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
    saveServidor,
  };
}

export async function resgatarCorreioNuvem(
  mailId: string,
  characterId: string
): Promise<{ sucesso: boolean; mensagem: string; saveServidor?: SaveJogo }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('resgatar_correio', {
    p_mail_id: mailId,
    p_character_id: characterId,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string; save?: unknown } | null;
  const saveServidor = res?.save ? migrarSave(res.save) ?? undefined : undefined;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
    saveServidor,
  };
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

export async function listarMensagensChat(
  canal: CanalChat
): Promise<MensagemChatNuvem[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from('chat_messages')
    .select('id, canal, sender_name, mensagem, created_at')
    .eq('canal', canal)
    .order('created_at', { ascending: false })
    .limit(30);
  return ((data ?? []) as MensagemChatNuvem[]).reverse();
}

export async function enviarMensagemChatNuvem(
  canal: CanalChat,
  senderName: string,
  mensagem: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) {
    return { sucesso: false, mensagem: 'Entre na aba Conta para enviar no chat online.' };
  }
  const { error } = await sb.from('chat_messages').insert({
    canal,
    user_id: user.id,
    sender_name: senderName,
    mensagem,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: 'Enviado.' };
}

export function assinarChatRealtime(
  aoReceber: (msg: MensagemChatNuvem) => void
): () => void {
  const sb = obterSupabase();
  if (!sb) return () => {};
  const channel = sb
    .channel('chat_messages_realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'chat_messages' },
      (payload) => {
        if (payload.new) {
          aoReceber(payload.new as MensagemChatNuvem);
        }
      }
    )
    .subscribe();

  return () => {
    void sb.removeChannel(channel);
  };
}

export async function listarGruposNuvem(): Promise<GrupoNuvem[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data: parties } = await sb
    .from('parties')
    .select('id, leader_name, min_level, max_level')
    .order('created_at', { ascending: false })
    .limit(20);

  const { data: members } = await sb.from('party_members').select('party_id');
  const contagem: Record<string, number> = {};
  for (const m of members ?? []) {
    const pid = String((m as { party_id: string }).party_id);
    contagem[pid] = (contagem[pid] ?? 0) + 1;
  }

  return (parties ?? []).map((p) => ({
    id: String(p.id),
    leader_name: String(p.leader_name),
    min_level: Number(p.min_level),
    max_level: Number(p.max_level),
    membros_count: contagem[String(p.id)] ?? 1,
  }));
}

export async function criarGrupoNuvem(
  characterName: string,
  nivelBase: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) return { sucesso: false, mensagem: 'Faça login na aba Conta.' };

  const { data, error } = await sb.rpc('criar_grupo', {
    p_leader_name: characterName,
    p_nivel_base: nivelBase,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string } | null;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Erro ao criar grupo.',
  };
}

export async function aceitarConviteGrupoNuvem(
  inviteId: string,
  characterName: string,
  nivelBase: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('aceitar_convite_grupo', {
    p_invite_id: inviteId,
    p_character_name: characterName,
    p_nivel_base: nivelBase,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string } | null;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
  };
}

export async function entrarGrupoNuvem(
  party: GrupoNuvem,
  characterName: string,
  nivelBase: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) return { sucesso: false, mensagem: 'Faça login na aba Conta.' };

  if (party.membros_count >= MAX_MEMBROS_GRUPO) {
    return { sucesso: false, mensagem: 'Grupo lotado (máximo 6 jogadores).' };
  }
  const nivelRef = Math.round((party.min_level + party.max_level) / 2);
  if (!podeDividirXpGrupo(nivelRef, nivelBase)) {
    return {
      sucesso: false,
      mensagem: `Diferença máxima de ${DIFERENCA_MAX_NIVEL_GRUPO} níveis para dividir XP.`,
    };
  }

  const { data: invite } = await sb
    .from('party_invites')
    .select('id')
    .eq('party_id', party.id)
    .eq('invited_user_id', user.id)
    .eq('status', 'pending')
    .maybeSingle();

  if (!invite?.id) {
    return {
      sucesso: false,
      mensagem: 'Você precisa de um convite pendente do grupo para entrar.',
    };
  }

  return aceitarConviteGrupoNuvem(String(invite.id), characterName, nivelBase);
}

export async function listarClasNuvem(): Promise<ClaNuvem[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from('guilds')
    .select('id, nome, emblema, xp_cla')
    .order('xp_cla', { ascending: false })
    .limit(20);
  return (data ?? []) as ClaNuvem[];
}

export async function criarClaNuvem(
  nome: string,
  emblema: string,
  characterName: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) return { sucesso: false, mensagem: 'Faça login na aba Conta.' };

  const { data, error } = await sb.rpc('criar_cla', {
    p_nome: nome.trim(),
    p_emblema: emblema,
    p_character_name: characterName,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string } | null;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Erro ao criar clã.',
  };
}

export async function aceitarConviteClaNuvem(
  inviteId: string,
  characterName: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const { data, error } = await sb.rpc('aceitar_convite_guilda', {
    p_invite_id: inviteId,
    p_character_name: characterName,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  const res = data as { sucesso?: boolean; mensagem?: string } | null;
  return {
    sucesso: Boolean(res?.sucesso),
    mensagem: res?.mensagem ?? 'Resposta inválida do servidor.',
  };
}

export async function entrarClaNuvem(
  guild: ClaNuvem,
  characterName: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) return { sucesso: false, mensagem: 'Faça login na aba Conta.' };

  const { data: invite } = await sb
    .from('guild_invites')
    .select('id')
    .eq('guild_id', guild.id)
    .eq('invited_user_id', user.id)
    .eq('status', 'pending')
    .maybeSingle();

  if (!invite?.id) {
    return {
      sucesso: false,
      mensagem: 'Você precisa de um convite pendente de um líder/oficial do clã.',
    };
  }

  return aceitarConviteClaNuvem(String(invite.id), characterName);
}

export async function criarCheckoutVip(): Promise<{
  sucesso: boolean;
  checkoutUrl: string | null;
  mensagem: string;
}> {
  const sb = obterSupabase();
  if (!sb) {
    return {
      sucesso: false,
      checkoutUrl: null,
      mensagem: 'Configure o Supabase e faça login na aba Conta para assinar.',
    };
  }
  const { data, error } = await sb.functions.invoke('mp-checkout', {
    body: {},
  });
  if (error || !data) {
    return {
      sucesso: false,
      checkoutUrl: null,
      mensagem: error?.message ?? 'Erro ao iniciar pagamento no Mercado Pago.',
    };
  }
  const res = data as {
    sucesso?: boolean;
    checkoutUrl?: string;
    mensagem?: string;
  };
  return {
    sucesso: Boolean(res.sucesso && res.checkoutUrl),
    checkoutUrl: res.checkoutUrl ?? null,
    mensagem: res.mensagem ?? 'Checkout criado!',
  };
}

export async function consultarVipServidor(): Promise<number | null> {
  const sb = obterSupabase();
  const user = await obterUsuarioAtual();
  if (!sb || !user) return null;
  const { data } = await sb
    .from('vip_subscriptions')
    .select('expires_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!data?.expires_at) return null;
  return new Date(String(data.expires_at)).getTime();
}

export interface AmigoNuvem {
  id: string;
  user_id: string;
  friend_user_id: string;
  friend_nick: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
}

export interface SussurroNuvem {
  id: string;
  sender_user_id: string;
  sender_nick: string;
  receiver_user_id: string;
  receiver_nick: string;
  mensagem: string;
  created_at: string;
}

export interface PresencaJogadorOnline {
  user_id: string;
  nick: string;
  nivel: number;
  mapa: string;
  online: boolean;
  vistoEmMs: number;
}

export async function listarAmigosNuvem(): Promise<AmigoNuvem[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from('friends')
    .select('*')
    .order('created_at', { ascending: false });
  return (data ?? []) as AmigoNuvem[];
}

export async function adicionarAmigoPorNickNuvem(
  nick: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const user = await obterUsuarioAtual();
  if (!user) return { sucesso: false, mensagem: 'Faça login primeiro.' };

  const { data: target } = await sb
    .from('characters')
    .select('user_id, nome')
    .ilike('nome', nick.trim())
    .limit(1)
    .maybeSingle();
  if (!target) {
    return { sucesso: false, mensagem: `Jogador "${nick}" não encontrado.` };
  }
  if (target.user_id === user.id) {
    return { sucesso: false, mensagem: 'Você não pode adicionar a si mesmo.' };
  }

  const { error } = await sb.from('friends').upsert({
    user_id: user.id,
    friend_user_id: target.user_id,
    friend_nick: target.nome,
    status: 'pending',
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: `Pedido enviado para ${target.nome}!` };
}

export async function responderPedidoAmigoNuvem(
  id: string,
  aceitar: boolean
): Promise<boolean> {
  const sb = obterSupabase();
  if (!sb) return false;
  if (!aceitar) {
    const { error } = await sb.from('friends').delete().eq('id', id);
    return !error;
  }
  const { error } = await sb
    .from('friends')
    .update({ status: 'accepted' })
    .eq('id', id);
  return !error;
}

export async function removerAmigoNuvem(id: string): Promise<boolean> {
  const sb = obterSupabase();
  if (!sb) return false;
  const { error } = await sb.from('friends').delete().eq('id', id);
  return !error;
}

export async function bloquearNickNuvem(
  nick: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const user = await obterUsuarioAtual();
  if (!user) return { sucesso: false, mensagem: 'Faça login primeiro.' };
  const { data: target } = await sb
    .from('characters')
    .select('user_id, nome')
    .ilike('nome', nick.trim())
    .limit(1)
    .maybeSingle();
  if (!target) {
    return { sucesso: false, mensagem: `Jogador "${nick}" não encontrado.` };
  }
  const { error } = await sb.from('friends').upsert({
    user_id: user.id,
    friend_user_id: target.user_id,
    friend_nick: target.nome,
    status: 'blocked',
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: `${target.nome} bloqueado.` };
}

export async function listarSussurrosNuvem(): Promise<SussurroNuvem[]> {
  const sb = obterSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from('whispers')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(40);
  return ((data ?? []) as SussurroNuvem[]).reverse();
}

export async function enviarSussurroNuvem(
  senderNick: string,
  receiverNick: string,
  mensagem: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const user = await obterUsuarioAtual();
  if (!user) return { sucesso: false, mensagem: 'Faça login primeiro.' };

  const { data: target } = await sb
    .from('characters')
    .select('user_id, nome')
    .ilike('nome', receiverNick.trim())
    .limit(1)
    .maybeSingle();
  if (!target) {
    return { sucesso: false, mensagem: `Jogador "${receiverNick}" não encontrado.` };
  }

  const { error } = await sb.from('whispers').insert({
    sender_user_id: user.id,
    sender_nick: senderNick,
    receiver_user_id: target.user_id,
    receiver_nick: target.nome,
    mensagem,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: `Sussurro enviado para ${target.nome}.` };
}

export async function denunciarJogadorNuvem(
  targetNick: string,
  motivo: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const sb = obterSupabase();
  if (!sb) return { sucesso: false, mensagem: 'Supabase não configurado.' };
  const user = await obterUsuarioAtual();
  if (!user) return { sucesso: false, mensagem: 'Faça login primeiro.' };
  const { error } = await sb.from('reports').insert({
    reporter_user_id: user.id,
    target_nick: targetNick,
    motivo,
  });
  if (error) return { sucesso: false, mensagem: error.message };
  return { sucesso: true, mensagem: `Denúncia contra ${targetNick} registrada.` };
}

export function entrarPresencaOnlineNuvem(
  info: PresencaJogadorOnline,
  onSync: (mapa: Record<string, PresencaJogadorOnline>) => void
): () => void {
  const sb = obterSupabase();
  if (!sb) return () => {};
  const channel = sb.channel('online', {
    config: { presence: { key: info.user_id } },
  });
  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<PresencaJogadorOnline>();
      const out: Record<string, PresencaJogadorOnline> = {};
      for (const [k, arr] of Object.entries(state)) {
        if (arr[0]) out[k] = arr[0];
      }
      onSync(out);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track(info);
      }
    });
  return () => {
    void sb.removeChannel(channel);
  };
}

export async function buscarPerfilPorNickNuvem(
  nick: string
): Promise<PersonagemNuvem | null> {
  const sb = obterSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from('characters')
    .select('id, user_id, nome, data, updated_at')
    .ilike('nome', nick.trim())
    .limit(1)
    .maybeSingle();
  return (data as PersonagemNuvem | null) ?? null;
}

export interface JogadorNoMapaRemoto {
  userId: string;
  nick: string;
  classe: string;
  visual?: string;
  paletaCabelo?: string;
  paletaRoupa?: string;
  visualEquipado?: VisualEquipamentoResumo;
  cosmeticosEquipados?: Partial<Record<string, string | null>>;
  x: number;
  y: number;
  direcao: number;
  anim: 'parado' | 'andar' | 'atacar';
  nivel: number;
  titulo?: string | null;
  hp?: number;
  hpMax?: number;
  sp?: number;
  spMax?: number;
  guilda?: string | null;
  alvoMonstroId?: string | null;
  fala?: string;
  falaAteMs?: number;
  atualizadoEmMs: number;
}

export async function obterAccessTokenAtual(): Promise<string | null> {
  const sb = obterSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ?? null;
}

export interface SnapshotServidorCliente {
  tipo: 'snapshot';
  hp: number;
  sp: number;
  xpBase: number;
  xpClasse: number;
  coroas: number;
  jogadorX: number;
  jogadorY: number;
  jogadorAndando: boolean;
  emCidade: boolean;
  cacando: boolean;
  acaoAtualBot: string;
  alvoMonstroUid: number | null;
  monstrosNoMapa: MonstroNoMapa[];
  lootsNoChao: LootNoChao[];
  eventosVisuais: EventoVisualCombate[];
}

export function conectarCanalMapaRealtime(
  mapaId: string,
  meuId: string,
  aoReceber: (payload: JogadorNoMapaRemoto) => void,
  aoReceberFala?: (nick: string, texto: string) => void,
  aoRemover?: (userId: string) => void,
  payloadInicial?: () => JogadorNoMapaRemoto,
  characterId?: string | null,
  opcoesAutoritativo?: {
    aoReceberSaveCompleto?: (save: SaveJogo) => void;
    aoReceberSnapshot?: (snap: SnapshotServidorCliente) => void;
  }
): {
  enviarPosicao: (payload: JogadorNoMapaRemoto) => void;
  enviarFala: (nick: string, texto: string) => void;
  enviarAcaoWs: (acao: AcaoJogo) => Promise<RespostaAcaoServidor | null>;
  solicitarRecarga: () => void;
  estaAutoritativo: () => boolean;
  sair: () => void;
} {
  if (realtimeWsUrl) {
    let ws: WebSocket | null = null;
    let fechado = false;
    let autoritativoAtivo = false;
    let seqAtual = 1;
    const pendentes = new Map<
      number,
      (resp: RespostaAcaoServidor | null) => void
    >();
    let timerReconeccao: number | null = null;

    const conectar = async () => {
      if (fechado) return;
      const token = await obterAccessTokenAtual();
      if (fechado) return;
      const urlFinal = token
        ? `${realtimeWsUrl}${realtimeWsUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
        : realtimeWsUrl;
      try {
        ws = new WebSocket(urlFinal);
      } catch {
        timerReconeccao = window.setTimeout(() => void conectar(), 3000);
        return;
      }

      ws.addEventListener('open', () => {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        const inicial = payloadInicial
          ? payloadInicial()
          : ({ userId: meuId } as JogadorNoMapaRemoto);
        ws.send(
          JSON.stringify({
            tipo: 'entrar',
            mapaId,
            characterId: characterId ?? undefined,
            player: inicial,
          })
        );
      });

      ws.addEventListener('message', (ev) => {
        let msg: Record<string, unknown> | null = null;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        if (!msg) return;
        if (msg.tipo === 'save_completo' && msg.save) {
          autoritativoAtivo = true;
          const migrado = migrarSave(msg.save);
          if (migrado) {
            opcoesAutoritativo?.aoReceberSaveCompleto?.(migrado);
          }
        } else if (msg.tipo === 'snapshot') {
          autoritativoAtivo = true;
          opcoesAutoritativo?.aoReceberSnapshot?.(
            msg as unknown as SnapshotServidorCliente
          );
        } else if (msg.tipo === 'resultado' && typeof msg.seq === 'number') {
          const resolver = pendentes.get(msg.seq);
          if (resolver) {
            pendentes.delete(msg.seq);
            const saveRes = msg.save ? migrarSave(msg.save) : null;
            if (saveRes) {
              resolver({
                sucesso: Boolean(msg.sucesso),
                mensagem: String(msg.mensagem ?? ''),
                save: saveRes,
                resumoDormir: (msg.resumoDormir as RespostaAcaoServidor['resumoDormir']) ?? null,
              });
            } else {
              resolver(null);
            }
          }
        } else if (msg.tipo === 'estado_sala' && Array.isArray(msg.jogadores)) {
          for (const j of msg.jogadores as JogadorNoMapaRemoto[]) {
            if (j && j.userId !== meuId) aoReceber(j);
          }
        } else if (msg.tipo === 'pos' && msg.player) {
          const p = msg.player as JogadorNoMapaRemoto;
          if (p.userId !== meuId) aoReceber(p);
        } else if (msg.tipo === 'chat' && msg.nick && msg.texto) {
          aoReceberFala?.(String(msg.nick), String(msg.texto));
        } else if (msg.tipo === 'saiu' && msg.userId) {
          aoRemover?.(String(msg.userId));
        }
      });

      ws.addEventListener('close', (ev) => {
        autoritativoAtivo = false;
        for (const [k, res] of pendentes.entries()) {
          res(null);
          pendentes.delete(k);
        }
        if (!fechado && ev.code !== 4001 && ev.code !== 4002 && ev.code !== 4003) {
          timerReconeccao = window.setTimeout(() => void conectar(), 3000);
        }
      });
    };

    void conectar();

    return {
      enviarPosicao: (payload) => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ tipo: 'pos', player: payload }));
        }
      },
      enviarFala: (nick, texto) => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ tipo: 'chat', nick, texto }));
        }
      },
      enviarAcaoWs: (acao) =>
        new Promise((resolve) => {
          if (!ws || ws.readyState !== WebSocket.OPEN || !autoritativoAtivo) {
            resolve(null);
            return;
          }
          const seq = seqAtual++;
          const timer = window.setTimeout(() => {
            if (pendentes.has(seq)) {
              pendentes.delete(seq);
              resolve(null);
            }
          }, 8000);
          pendentes.set(seq, (resp) => {
            window.clearTimeout(timer);
            resolve(resp);
          });
          ws.send(JSON.stringify({ tipo: 'acao', seq, acao }));
        }),
      solicitarRecarga: () => {
        if (ws && ws.readyState === WebSocket.OPEN && autoritativoAtivo) {
          ws.send(JSON.stringify({ tipo: 'recarregar' }));
        }
      },
      estaAutoritativo: () => autoritativoAtivo,
      sair: () => {
        fechado = true;
        autoritativoAtivo = false;
        if (timerReconeccao !== null) {
          window.clearTimeout(timerReconeccao);
          timerReconeccao = null;
        }
        ws?.close();
        ws = null;
      },
    };
  }

  const sb = obterSupabase();
  if (!sb) {
    return {
      enviarPosicao: () => {},
      enviarFala: () => {},
      enviarAcaoWs: async () => null,
      solicitarRecarga: () => {},
      estaAutoritativo: () => false,
      sair: () => {},
    };
  }
  let inscrito = false;
  let ultimoTrackMs = 0;
  const channel = sb.channel(`mapa:${mapaId}`, {
    config: {
      broadcast: { self: false },
      presence: { key: meuId },
    },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<JogadorNoMapaRemoto>();
      for (const [key, arr] of Object.entries(state)) {
        if (key === meuId) continue;
        const p = arr[0];
        if (p && p.userId !== meuId) {
          aoReceber(p);
        }
      }
    })
    .on('presence', { event: 'leave' }, ({ key }) => {
      if (key && key !== meuId) {
        aoRemover?.(key);
      }
    })
    .on('broadcast', { event: 'pos' }, ({ payload }) => {
      const p = payload as JogadorNoMapaRemoto | undefined;
      if (p && p.userId !== meuId) aoReceber(p);
    })
    .on('broadcast', { event: 'chat' }, ({ payload }) => {
      const p = payload as { nick?: string; texto?: string } | undefined;
      if (p?.nick && p?.texto) aoReceberFala?.(p.nick, p.texto);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        inscrito = true;
        if (payloadInicial) {
          const p = payloadInicial();
          ultimoTrackMs = Date.now();
          await channel.track(p);
        }
      }
    });

  return {
    enviarPosicao: (payload) => {
      if (!inscrito) return;
      void channel.send({ type: 'broadcast', event: 'pos', payload });
      const agora = Date.now();
      if (agora - ultimoTrackMs >= 5000) {
        ultimoTrackMs = agora;
        void channel.track(payload);
      }
    },
    enviarFala: (nick, texto) => {
      if (!inscrito) return;
      void channel.send({
        type: 'broadcast',
        event: 'chat',
        payload: { nick, texto },
      });
    },
    enviarAcaoWs: async () => null,
    solicitarRecarga: () => {},
    estaAutoritativo: () => false,
    sair: () => {
      inscrito = false;
      void sb.removeChannel(channel);
    },
  };
}
