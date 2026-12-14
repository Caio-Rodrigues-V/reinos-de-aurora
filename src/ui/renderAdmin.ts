import { obterSupabase, supabaseConfigurado } from './supabase';

interface SuspeitaRow {
  id: string;
  user_id: string;
  character_id: string | null;
  motivo: string;
  resumo: unknown;
  status: string;
  criado_em: string;
}

interface AuditLogRow {
  id: string;
  user_id: string;
  character_id: string | null;
  acao: string;
  payload: Record<string, unknown>;
  ip_hash: string | null;
  criado_em: string;
}

export async function montarPainelAdmin(container: HTMLElement): Promise<void> {
  container.innerHTML =
    '<div style="padding:24px;max-width:1100px;margin:0 auto;color:#f4efe6">Carregando painel /admin...</div>';

  const supabase = obterSupabase();
  if (!supabaseConfigurado() || !supabase) {
    container.innerHTML = `
      <div style="padding:24px;max-width:720px;margin:40px auto;background:#151221;border:1px solid #5a5248;border-radius:8px;color:#f4efe6">
        <h2>Administração — Reinos de Aurora</h2>
        <p>Supabase não configurado neste ambiente. Conecte as variáveis <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> para moderar jogadores online.</p>
        <a href="/" class="btn">Voltar ao jogo</a>
      </div>
    `;
    return;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    container.innerHTML = `
      <div style="padding:24px;max-width:520px;margin:40px auto;background:#151221;border:1px solid #5a5248;border-radius:8px;color:#f4efe6">
        <h2>Acesso restrito (/admin)</h2>
        <p>Faça login na conta de administrador no jogo antes de abrir <code>/admin</code>.</p>
        <a href="/" class="btn">Ir para o login</a>
      </div>
    `;
    return;
  }

  const { data: adminRow } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!adminRow) {
    container.innerHTML = `
      <div style="padding:24px;max-width:520px;margin:40px auto;background:#151221;border:1px solid #8e1b2a;border-radius:8px;color:#f4efe6">
        <h2>Acesso negado</h2>
        <p>Seu usuário não está listado na tabela <code>admins</code>.</p>
        <a href="/" class="btn">Voltar ao jogo</a>
      </div>
    `;
    return;
  }

  let filtroStatus = 'aberta';
  let usuarioSelecionado: string | null = null;
  let feedback = '';

  async function renderAdmin(): Promise<void> {
    if (!supabase) return;
    let query = supabase
      .from('suspeitas')
      .select('*')
      .order('criado_em', { ascending: false })
      .limit(100);
    if (filtroStatus !== 'todas') {
      query = query.eq('status', filtroStatus);
    }
    const { data: suspeitas } = await query;
    const listaSuspeitas = (suspeitas ?? []) as SuspeitaRow[];

    let logsJogador: AuditLogRow[] = [];
    if (usuarioSelecionado) {
      const { data: logs } = await supabase
        .from('audit_log')
        .select('*')
        .eq('user_id', usuarioSelecionado)
        .order('criado_em', { ascending: false })
        .limit(50);
      logsJogador = (logs ?? []) as AuditLogRow[];
    }

    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.style.cssText =
      'padding:20px;max-width:1180px;margin:0 auto;color:#f4efe6;display:flex;flex-direction:column;gap:14px';

    const header = document.createElement('div');
    header.style.cssText =
      'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap';
    header.innerHTML = `
      <div>
        <h1 style="margin:0;font-size:1.35rem;color:#ffd75e">Painel /admin — Auditoria &amp; Moderação</h1>
        <small style="color:#9aa6c8">Suspeitas, log de auditoria e reversão de troca/mercado</small>
      </div>
      <a href="/" class="btn">Voltar ao jogo</a>
    `;
    wrap.appendChild(header);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = 'feedback';
      fb.textContent = feedback;
      wrap.appendChild(fb);
    }

    const filterRow = document.createElement('div');
    filterRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    for (const st of ['aberta', 'advertida', 'suspensa', 'banida', 'todas']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = filtroStatus === st ? 'btn btn-tab active' : 'btn';
      b.textContent = st.toUpperCase();
      b.addEventListener('click', () => {
        filtroStatus = st;
        void renderAdmin();
      });
      filterRow.appendChild(b);
    }
    wrap.appendChild(filterRow);

    const grid = document.createElement('div');
    grid.style.cssText =
      'display:grid;grid-template-columns:1.2fr 1fr;gap:14px;align-items:start';

    const suspPanel = document.createElement('section');
    suspPanel.className = 'panel';
    suspPanel.innerHTML = `<div class="panel-header"><h2>Suspeitas (${listaSuspeitas.length})</h2></div>`;

    if (listaSuspeitas.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bot-hint';
      empty.textContent = 'Nenhuma suspeita neste filtro.';
      suspPanel.appendChild(empty);
    } else {
      for (const s of listaSuspeitas) {
        const card = document.createElement('div');
        card.className = 'slot-row';
        card.style.flexDirection = 'column';
        card.style.alignItems = 'stretch';
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;gap:8px">
            <strong>${s.motivo}</strong>
            <span class="points-pill">${s.status}</span>
          </div>
          <small style="color:#9aa6c8">Conta: ${s.user_id} · ${new Date(s.criado_em).toLocaleString('pt-BR')}</small>
        `;
        const btns = document.createElement('div');
        btns.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';

        const btnLogs = document.createElement('button');
        btnLogs.type = 'button';
        btnLogs.className = 'btn';
        btnLogs.textContent = 'Ver audit_log';
        btnLogs.addEventListener('click', () => {
          usuarioSelecionado = s.user_id;
          void renderAdmin();
        });

        const aplicarModeracao = async (
          novoStatusMod: 'advertido' | 'suspenso' | 'banido',
          novoStatusSusp: string
        ) => {
          if (!supabase) return;
          const suspensoAte =
            novoStatusMod === 'suspenso'
              ? new Date(Date.now() + 24 * 3600_000).toISOString()
              : null;
          await supabase.from('account_moderation').upsert({
            user_id: s.user_id,
            status: novoStatusMod,
            suspenso_ate: suspensoAte,
            aviso: s.motivo,
            atualizado_em: new Date().toISOString(),
          });
          await supabase
            .from('suspeitas')
            .update({ status: novoStatusSusp })
            .eq('id', s.id);
          feedback = `Ação "${novoStatusMod}" aplicada em ${s.user_id}.`;
          void renderAdmin();
        };

        const btnAdv = document.createElement('button');
        btnAdv.type = 'button';
        btnAdv.className = 'btn';
        btnAdv.textContent = 'Advertir';
        btnAdv.addEventListener('click', () => void aplicarModeracao('advertido', 'advertida'));

        const btnSusp = document.createElement('button');
        btnSusp.type = 'button';
        btnSusp.className = 'btn';
        btnSusp.textContent = 'Suspender 24h';
        btnSusp.addEventListener('click', () => void aplicarModeracao('suspenso', 'suspensa'));

        const btnBan = document.createElement('button');
        btnBan.type = 'button';
        btnBan.className = 'btn btn-danger';
        btnBan.textContent = 'Banir';
        btnBan.addEventListener('click', () => void aplicarModeracao('banido', 'banida'));

        btns.append(btnLogs, btnAdv, btnSusp, btnBan);
        card.appendChild(btns);
        suspPanel.appendChild(card);
      }
    }

    const logPanel = document.createElement('section');
    logPanel.className = 'panel';
    logPanel.innerHTML = `<div class="panel-header"><h2>audit_log do jogador</h2></div>`;
    if (!usuarioSelecionado) {
      const hint = document.createElement('div');
      hint.className = 'bot-hint';
      hint.textContent = 'Selecione uma suspeita à esquerda para ver o audit_log.';
      logPanel.appendChild(hint);
    } else if (logsJogador.length === 0) {
      const hint = document.createElement('div');
      hint.className = 'bot-hint';
      hint.textContent = 'Sem entradas no audit_log (ou leitura restrita ao service role).';
      logPanel.appendChild(hint);
    } else {
      for (const lg of logsJogador) {
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong>${lg.acao}</strong>
            <span>${new Date(lg.criado_em).toLocaleString('pt-BR')} · IP ${lg.ip_hash ?? '-'}</span>
          </div>
        `;
        if (lg.acao === 'troca' || lg.acao === 'mercado') {
          const btnRev = document.createElement('button');
          btnRev.type = 'button';
          btnRev.className = 'btn';
          btnRev.textContent = 'Reverter transação';
          btnRev.addEventListener('click', async () => {
            if (!supabase) return;
            await supabase.rpc('reverter_transacao_audit', { p_audit_id: lg.id });
            feedback = `Solicitada reversão da transação (${lg.acao}) ${lg.id}.`;
            void renderAdmin();
          });
          row.appendChild(btnRev);
        }
        logPanel.appendChild(row);
      }
    }

    grid.append(suspPanel, logPanel);
    wrap.appendChild(grid);

    const ecoPanel = document.createElement('section');
    ecoPanel.id = 'admin-economia-panel';
    ecoPanel.className = 'panel';
    const { data: logsEco } = await supabase
      .from('audit_log')
      .select('payload, criado_em')
      .order('criado_em', { ascending: false })
      .limit(500);
    const porDia = new Map<string, { entrada: number; saida: number }>();
    for (const row of (logsEco ?? []) as Array<{
      payload?: { coroasAntes?: number; coroasDepois?: number };
      criado_em: string;
    }>) {
      const antes = Number(row.payload?.coroasAntes ?? 0);
      const depois = Number(row.payload?.coroasDepois ?? 0);
      const delta = depois - antes;
      if (delta === 0) continue;
      const dia = row.criado_em.slice(0, 10);
      const cur = porDia.get(dia) ?? { entrada: 0, saida: 0 };
      if (delta > 0) cur.entrada += delta;
      else cur.saida += Math.abs(delta);
      porDia.set(dia, cur);
    }
    const linhasEco = Array.from(porDia.entries())
      .map(
        ([dia, v]) =>
          `<div class="slot-row"><strong>${dia}</strong><span>Entrada: +${v.entrada.toLocaleString('pt-BR')} · Saída: -${v.saida.toLocaleString('pt-BR')} · Saldo: ${(v.entrada - v.saida).toLocaleString('pt-BR')}</span></div>`
      )
      .join('');
    ecoPanel.innerHTML = `<div class="panel-header"><h2>Economia diária (Coroas via audit_log)</h2></div>${
      linhasEco ||
      '<div class="bot-hint">Sem movimentações registradas no audit_log ainda.</div>'
    }`;
    wrap.appendChild(ecoPanel);

    const evPanel = document.createElement('section');
    evPanel.className = 'panel';
    evPanel.innerHTML = `
      <div class="panel-header"><h2>Criar Evento de Mundo (E10)</h2></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select id="adm-ev-tipo" class="name-input">
          <option value="xp_dobro">XP em Dobro</option>
          <option value="chuva_coroas">Chuva de Coroas (+100%)</option>
          <option value="invasao_mundo">Invasão</option>
          <option value="caca_tesouro">Caça ao Tesouro</option>
        </select>
        <input id="adm-ev-titulo" type="text" class="name-input" placeholder="Título do evento" value="Fim de Semana XP 2x" />
        <input id="adm-ev-horas" type="number" min="1" max="168" class="name-input" value="2" style="width:80px" title="Duração (horas)" />
        <button id="adm-ev-criar" type="button" class="btn btn-tab active">Publicar Evento</button>
      </div>
    `;
    evPanel.querySelector('#adm-ev-criar')?.addEventListener('click', async () => {
      if (!supabase) return;
      const tipo = (evPanel.querySelector('#adm-ev-tipo') as HTMLSelectElement).value;
      const titulo = (evPanel.querySelector('#adm-ev-titulo') as HTMLInputElement).value.trim() || 'Evento de Mundo';
      const horas = Math.max(1, Number((evPanel.querySelector('#adm-ev-horas') as HTMLInputElement).value) || 1);
      const inicio = new Date();
      const fim = new Date(inicio.getTime() + horas * 3600_000);
      await supabase.from('world_events').insert({
        tipo,
        titulo,
        inicio: inicio.toISOString(),
        fim: fim.toISOString(),
        parametros: tipo === 'xp_dobro' ? { xpMult: 2 } : tipo === 'chuva_coroas' ? { coroasMult: 2 } : {},
      });
      feedback = `Evento "${titulo}" publicado (${horas}h).`;
      void renderAdmin();
    });
    wrap.appendChild(evPanel);

    container.appendChild(wrap);
  }

  await renderAdmin();
}
