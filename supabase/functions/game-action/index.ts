import { createClient } from 'jsr:@supabase/supabase-js@2';
import {
  executarAcaoServidor,
  type AcaoJogo,
} from '../../../src/game/actions.ts';
import { migrarSave } from '../../../src/game/save.ts';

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
    const supabaseServiceKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? supabaseAnonKey;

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
      acao?: AcaoJogo;
    };

    if (!body.characterId || !body.acao) {
      return new Response(
        JSON.stringify({ sucesso: false, mensagem: 'Parâmetros inválidos.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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
