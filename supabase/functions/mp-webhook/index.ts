import { createClient } from 'jsr:@supabase/supabase-js@2';

Deno.serve(async (req: Request) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const mpAccessToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !mpAccessToken) {
      return new Response('Missing server secrets', { status: 500 });
    }

    const url = new URL(req.url);
    let paymentId = url.searchParams.get('data.id') ?? url.searchParams.get('id');

    if (!paymentId && req.method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as {
        data?: { id?: string | number };
        type?: string;
      };
      if (body.data?.id) {
        paymentId = String(body.data.id);
      }
    }

    if (!paymentId) {
      return new Response('Ignored: no payment id', { status: 200 });
    }

    // Consulta direta ao Mercado Pago para confirmar pagamento no servidor
    const mpRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        headers: { Authorization: `Bearer ${mpAccessToken}` },
      }
    );

    if (!mpRes.ok) {
      return new Response('Failed to verify payment', { status: 502 });
    }

    const payment = (await mpRes.json()) as {
      id: number | string;
      status: string;
      external_reference?: string;
      transaction_amount?: number;
    };

    if (payment.status !== 'approved' || !payment.external_reference) {
      return new Response('Payment not approved yet', { status: 200 });
    }

    const userId = payment.external_reference;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Idempotência: evita ativar duas vezes o mesmo pagamento
    const { data: existing } = await supabaseAdmin
      .from('vip_payments')
      .select('id')
      .eq('mp_payment_id', String(payment.id))
      .maybeSingle();

    if (existing) {
      return new Response('Already processed', { status: 200 });
    }

    await supabaseAdmin.from('vip_payments').insert({
      user_id: userId,
      mp_payment_id: String(payment.id),
      amount_brl: payment.transaction_amount ?? 10,
      status: 'approved',
    });

    const { data: sub } = await supabaseAdmin
      .from('vip_subscriptions')
      .select('expires_at')
      .eq('user_id', userId)
      .maybeSingle();

    const baseMs = sub?.expires_at
      ? Math.max(Date.now(), new Date(sub.expires_at).getTime())
      : Date.now();
    const novoExpiraMs = baseMs + 30 * 24 * 3600 * 1000;
    const novoExpiraIso = new Date(novoExpiraMs).toISOString();

    await supabaseAdmin.from('vip_subscriptions').upsert({
      user_id: userId,
      expires_at: novoExpiraIso,
      updated_at: new Date().toISOString(),
    });

    // Atualiza todos os personagens do usuário com o status VIP
    const { data: chars } = await supabaseAdmin
      .from('characters')
      .select('id, data')
      .eq('user_id', userId);

    for (const ch of chars ?? []) {
      const novoData = {
        ...(ch.data as Record<string, unknown>),
        isVip: true,
        vipExpiresAtMs: novoExpiraMs,
      };
      await supabaseAdmin
        .from('characters')
        .update({ data: novoData, updated_at: new Date().toISOString() })
        .eq('id', ch.id);
    }

    return new Response('VIP activated', { status: 200 });
  } catch {
    return new Response('Webhook error', { status: 500 });
  }
});
