import { createClient } from 'jsr:@supabase/supabase-js@2';
import {
  executarAcaoServidor,
  type AcaoJogo,
} from '../../../src/game/actions.ts';
import {
  detectarSuspeitaAuditoria,
  mapearAcaoParaAuditoria,
  verificarLimiteAcoes,
} from '../../../src/game/audit.ts';
import { migrarSave } from '../../../src/game/save.ts';

const rateLimitsPorConta = new Map<string, number[]>();
const ultimoMercadoPorConta = new Map<string, number>();

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Não autenticado.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseServiceKey) {
      return new Response(
        JSON.stringify({
          sucesso: false,
          mensagem: 'Configuração ausente: SUPABASE_SERVICE_ROLE_KEY.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminSupabase = createClient(supabaseUrl, supabaseServiceKey);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Sessão inválida.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json()) as {
      characterId?: string;
      sessionToken?: string;
      acao?: AcaoJogo;
    };

    if (!body.characterId || !body.acao) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Parâmetros inválidos.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const agoraMs = Date.now();
    const rl = verificarLimiteAcoes(
      rateLimitsPorConta.get(user.id) ?? [],
      agoraMs,
      10
    );
    rateLimitsPorConta.set(user.id, rl.timestampsRecentes);
    if (!rl.permitido) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Limite de ações por segundo excedido.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ipRaw =
      req.headers.get('cf-connecting-ip') ??
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      '0.0.0.0';
    const ipHash = await hashIp(ipRaw);
    const maxContasIp = Number(Deno.env.get('MAX_CONTAS_POR_IP') ?? '3');

    const { data: mod } = await adminSupabase
      .from('account_moderation')
      .select('status, suspenso_ate, aviso')
      .eq('user_id', user.id)
      .maybeSingle();
    if (mod?.status === 'banido') {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Conta banida.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (
      mod?.status === 'suspenso' &&
      mod.suspenso_ate &&
      new Date(mod.suspenso_ate).getTime() > agoraMs
    ) {
      return new Response(
        JSON.stringify({
          sucesso: false,
          mensagem: `Conta suspensa até ${new Date(mod.suspenso_ate).toLocaleString('pt-BR')}.`,
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const corteAtivoIso = new Date(agoraMs - 5 * 60_000).toISOString();
    const { data: sessoesIp } = await adminSupabase
      .from('active_sessions')
      .select('user_id')
      .eq('ip_hash', ipHash)
      .gte('atualizado_em', corteAtivoIso);
    const usuariosNoIp = new Set((sessoesIp ?? []).map((s) => s.user_id));
    if (!usuariosNoIp.has(user.id) && usuariosNoIp.size >= maxContasIp) {
      return new Response(
        JSON.stringify({
          sucesso: false,
          mensagem: 'Limite de contas simultâneas por IP atingido.',
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3B: Se o personagem estiver com sessão ativa no servidor Railway (ws:*), game-action recusa para evitar dois donos.
    const { data: sessaoWs } = await adminSupabase
      .from('active_sessions')
      .select('session_token, atualizado_em')
      .eq('character_id', body.characterId)
      .maybeSingle();
    if (
      sessaoWs &&
      typeof sessaoWs.session_token === 'string' &&
      sessaoWs.session_token.startsWith('ws:') &&
      new Date(sessaoWs.atualizado_em).getTime() >= agoraMs - 60_000
    ) {
      return new Response(
        JSON.stringify({
          sucesso: false,
          mensagem: 'Personagem com sessão ativa no servidor em tempo real.',
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (body.sessionToken) {
      await adminSupabase.from('active_sessions').upsert({
        character_id: body.characterId,
        user_id: user.id,
        session_token: body.sessionToken,
        ip_hash: ipHash,
        atualizado_em: new Date(agoraMs).toISOString(),
      });
    }

    const { data: row, error: fetchError } = await supabase
      .from('characters')
      .select('id, user_id, data')
      .eq('id', body.characterId)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !row) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Personagem não encontrado.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const save = migrarSave(row.data);
    if (!save) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Save corrompido.' }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const resultado = executarAcaoServidor(save, body.acao, Date.now());

    if (!resultado.sucesso && body.acao.tipo === 'sincronizar') {
      await adminSupabase.from('suspeitas').insert({
        user_id: user.id,
        character_id: body.characterId,
        motivo: resultado.mensagem,
        resumo: body.acao.resumo ?? null,
      });
      return new Response(
        JSON.stringify({
          sucesso: false,
          mensagem: resultado.mensagem,
          save,
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { error: updateError } = await adminSupabase
      .from('characters')
      .update({
        nome: resultado.save.personagem.nome,
        data: resultado.save,
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.characterId)
      .eq('user_id', user.id);

    if (updateError) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: updateError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const acaoAudit = mapearAcaoParaAuditoria(body.acao.tipo);
    if (body.acao.tipo === 'mercado') {
      const ant = ultimoMercadoPorConta.get(user.id) ?? 0;
      const diff = agoraMs - ant;
      ultimoMercadoPorConta.set(user.id, agoraMs);
      if (ant > 0 && diff < 200) {
        await adminSupabase.from('suspeitas').insert({
          user_id: user.id,
          character_id: body.characterId,
          motivo: `Ação de mercado em ${diff}ms (< 200ms)`,
          resumo: body.acao,
        });
      }
    }
    if (acaoAudit) {
      await adminSupabase.from('audit_log').insert({
        user_id: user.id,
        character_id: body.characterId,
        acao: acaoAudit,
        payload: {
          ...body.acao,
          coroasAntes: save.personagem.coroas,
          coroasDepois: resultado.save.personagem.coroas,
        },
        ip_hash: ipHash,
      });
    }

    if (body.acao.tipo === 'sincronizar' && body.acao.resumo) {
      const susp = detectarSuspeitaAuditoria({
        resumo: body.acao.resumo,
        xpGanhoNoPeriodo: Math.max(
          0,
          resultado.save.personagem.xpBase - save.personagem.xpBase
        ),
        coroasSemOrigem:
          body.acao.resumo.coroasGanhas >
          (save.personagem.coroas + body.acao.resumo.coroasGanhas)
            ? 1
            : 0,
      });
      if (susp.suspeito) {
        await adminSupabase.from('suspeitas').insert({
          user_id: user.id,
          character_id: body.characterId,
          motivo: susp.motivos.join('; '),
          resumo: body.acao.resumo,
        });
      }
    }

    return new Response(JSON.stringify(resultado), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        sucesso: false,
        mensagem: err instanceof Error ? err.message : 'Erro interno.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
