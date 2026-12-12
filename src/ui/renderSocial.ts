import {
  LIMITE_MENSAGENS_POR_MINUTO,
  filtrarPalavroes,
  verificarLimiteChat,
  type CanalChat,
} from '../game/chatFilter';
import type { SaveJogo } from '../game/save';
import {
  criarClaNuvem,
  criarGrupoNuvem,
  entrarClaNuvem,
  entrarGrupoNuvem,
  enviarMensagemChatNuvem,
  listarClasNuvem,
  listarGruposNuvem,
  listarMensagensChat,
  supabaseConfigurado,
  type ClaNuvem,
  type GrupoNuvem,
  type MensagemChatNuvem,
} from './supabase';

export interface EstadoSocialUi {
  subAba: 'chat' | 'grupo' | 'cla';
  canalChat: CanalChat;
  mensagensPorCanal: Record<CanalChat, MensagemChatNuvem[]>;
  timestampsEnvio: number[];
  textoChat: string;
  grupos: GrupoNuvem[];
  clas: ClaNuvem[];
  nomeClaInput: string;
  emblemaClaInput: string;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoSocialUi(): EstadoSocialUi {
  return {
    subAba: 'chat',
    canalChat: 'global',
    mensagensPorCanal: {
      global: [],
      comercio: [],
      cla: [],
      grupo: [],
    },
    timestampsEnvio: [],
    textoChat: '',
    grupos: [],
    clas: [],
    nomeClaInput: '',
    emblemaClaInput: '★',
    mensagem: `Chat com limite de ${LIMITE_MENSAGENS_POR_MINUTO} msg/min e filtro ativo.`,
    erro: false,
  };
}

export async function carregarDadosSocial(
  ui: EstadoSocialUi,
  aoAtualizar: () => void
): Promise<void> {
  if (!supabaseConfigurado()) return;
  const [msgs, grps, clas] = await Promise.all([
    listarMensagensChat(ui.canalChat),
    listarGruposNuvem(),
    listarClasNuvem(),
  ]);
  ui.mensagensPorCanal[ui.canalChat] = msgs;
  ui.grupos = grps;
  ui.clas = clas;
  aoAtualizar();
}

export function registrarAnuncioCartaLocal(
  ui: EstadoSocialUi,
  nomeJogador: string,
  nomeCarta: string
): void {
  const msg: MensagemChatNuvem = {
    id: `local-${Date.now()}`,
    canal: 'global',
    sender_name: 'Anúncio',
    mensagem: `${nomeJogador} encontrou ${nomeCarta}!`,
    created_at: new Date().toISOString(),
  };
  ui.mensagensPorCanal.global.push(msg);
  if (ui.mensagensPorCanal.global.length > 40) {
    ui.mensagensPorCanal.global.shift();
  }
}

export function renderizarSocial(
  container: HTMLElement,
  save: SaveJogo,
  ui: EstadoSocialUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';
  const { personagem } = save;

  const panel = document.createElement('section');
  panel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';
  header.innerHTML = `<h2>Social — Chat, Grupo e Clã</h2>`;

  const subTabs = document.createElement('div');
  subTabs.className = 'nav-tabs';
  const abas: Array<{ id: EstadoSocialUi['subAba']; label: string }> = [
    { id: 'chat', label: 'Chat' },
    { id: 'grupo', label: 'Grupo (até 6)' },
    { id: 'cla', label: 'Clã' },
  ];
  for (const a of abas) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.subAba === a.id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = a.label;
    b.addEventListener('click', () => {
      ui.subAba = a.id;
      aoAtualizar();
    });
    subTabs.appendChild(b);
  }
  header.appendChild(subTabs);
  panel.appendChild(header);

  if (ui.subAba === 'chat') {
    const canaisRow = document.createElement('div');
    canaisRow.className = 'nav-tabs';
    const canais: Array<{ id: CanalChat; label: string }> = [
      { id: 'global', label: 'Global' },
      { id: 'comercio', label: 'Comércio' },
      { id: 'cla', label: 'Clã' },
      { id: 'grupo', label: 'Grupo' },
    ];
    for (const c of canais) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = ui.canalChat === c.id ? 'btn btn-tab active' : 'btn btn-tab';
      b.textContent = c.label;
      b.addEventListener('click', () => {
        ui.canalChat = c.id;
        void carregarDadosSocial(ui, aoAtualizar);
        aoAtualizar();
      });
      canaisRow.appendChild(b);
    }
    panel.appendChild(canaisRow);

    const log = document.createElement('div');
    log.className = 'combat-log';
    const msgs = ui.mensagensPorCanal[ui.canalChat];
    if (msgs.length === 0) {
      const p = document.createElement('div');
      p.className = 'log-line';
      p.textContent = 'Nenhuma mensagem neste canal ainda.';
      log.appendChild(p);
    } else {
      for (const m of msgs) {
        const p = document.createElement('div');
        p.className = 'log-line';
        if (m.sender_name.startsWith('[VIP]')) {
          p.style.color = '#f5b942';
        }
        p.textContent = `[${m.sender_name}]: ${m.mensagem}`;
        log.appendChild(p);
      }
    }
    panel.appendChild(log);

    const sendRow = document.createElement('div');
    sendRow.className = 'actions-row';

    const inp = document.createElement('input');
    inp.id = 'social-chat-input';
    inp.type = 'text';
    inp.maxLength = 200;
    inp.className = 'name-input';
    inp.style.flex = '1';
    inp.placeholder = `Escreva em ${ui.canalChat}...`;
    inp.value = ui.textoChat;
    inp.addEventListener('input', () => {
      ui.textoChat = inp.value;
    });

    const btnEnviar = document.createElement('button');
    btnEnviar.type = 'button';
    btnEnviar.className = 'btn btn-tab active';
    btnEnviar.textContent = 'Enviar';
    btnEnviar.addEventListener('click', async () => {
      const lim = verificarLimiteChat(ui.timestampsEnvio, Date.now());
      if (!lim.permitido) {
        ui.mensagem = `Limite de ${LIMITE_MENSAGENS_POR_MINUTO} mensagens por minuto atingido.`;
        ui.erro = true;
        aoAtualizar();
        return;
      }

      const limpo = filtrarPalavroes(ui.textoChat.trim());
      if (!limpo) return;

      ui.timestampsEnvio = lim.proximosTimestamps;
      ui.textoChat = '';

      const nomeRemetente = save.isVip
        ? `[VIP] ${personagem.nome}`
        : personagem.nome;

      if (supabaseConfigurado()) {
        const res = await enviarMensagemChatNuvem(
          ui.canalChat,
          nomeRemetente,
          limpo
        );
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        if (res.sucesso) {
          await carregarDadosSocial(ui, aoAtualizar);
        }
      } else {
        ui.mensagensPorCanal[ui.canalChat].push({
          id: `local-${Date.now()}`,
          canal: ui.canalChat,
          sender_name: nomeRemetente,
          mensagem: limpo,
          created_at: new Date().toISOString(),
        });
        ui.mensagem = 'Mensagem enviada (modo local).';
        ui.erro = false;
      }
      aoAtualizar();
    });

    sendRow.append(inp, btnEnviar);
    panel.appendChild(sendRow);
  } else if (ui.subAba === 'grupo') {
    const info = document.createElement('div');
    info.className = 'tooltip-box';
    info.innerHTML = `
      <div class="tooltip-title">Grupos (máx. 6 jogadores · diferença máxima de 15 níveis)</div>
      <div>Postura atual no Bot: <strong>${save.configBot.grupo?.postura ?? 'dano'}</strong> · Seguir líder: <strong>${
        save.configBot.grupo?.seguirLider ? 'Sim' : 'Não'
      }</strong></div>
    `;
    panel.appendChild(info);

    const btnCriar = document.createElement('button');
    btnCriar.type = 'button';
    btnCriar.className = 'btn btn-tab active';
    btnCriar.textContent = 'Criar grupo para meu nível';
    btnCriar.addEventListener('click', async () => {
      const res = await criarGrupoNuvem(personagem.nome, personagem.nivelBase);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      await carregarDadosSocial(ui, aoAtualizar);
    });
    panel.appendChild(btnCriar);

    const list = document.createElement('div');
    list.className = 'slots-list';
    for (const g of ui.grupos) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.innerHTML = `
        <div class="slot-meta">
          <strong>Grupo de ${g.leader_name} (${g.membros_count}/6)</strong>
          <span>Faixa de XP: Nv. ${g.min_level} – ${g.max_level}</span>
        </div>
      `;
      const btnEntrar = document.createElement('button');
      btnEntrar.type = 'button';
      btnEntrar.className = 'btn';
      btnEntrar.textContent = 'Entrar';
      btnEntrar.addEventListener('click', async () => {
        const res = await entrarGrupoNuvem(
          g,
          personagem.nome,
          personagem.nivelBase
        );
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        await carregarDadosSocial(ui, aoAtualizar);
      });
      row.appendChild(btnEntrar);
      list.appendChild(row);
    }
    panel.appendChild(list);
  } else {
    // Clã: nome, emblema, cargos e missões diárias
    const createRow = document.createElement('div');
    createRow.className = 'actions-row';

    const inpNome = document.createElement('input');
    inpNome.id = 'social-cla-nome';
    inpNome.type = 'text';
    inpNome.className = 'name-input';
    inpNome.style.flex = '1';
    inpNome.placeholder = 'Nome do novo clã';
    inpNome.value = ui.nomeClaInput;
    inpNome.addEventListener('input', () => {
      ui.nomeClaInput = inpNome.value;
    });

    const selEmblema = document.createElement('select');
    selEmblema.className = 'name-input';
    selEmblema.style.width = '80px';
    for (const emb of ['★', '◆', '▲', '❖', '✦']) {
      const opt = document.createElement('option');
      opt.value = emb;
      opt.textContent = emb;
      opt.selected = ui.emblemaClaInput === emb;
      selEmblema.appendChild(opt);
    }
    selEmblema.addEventListener('change', () => {
      ui.emblemaClaInput = selEmblema.value;
    });

    const btnFundar = document.createElement('button');
    btnFundar.type = 'button';
    btnFundar.className = 'btn btn-tab active';
    btnFundar.textContent = 'Fundar Clã';
    btnFundar.addEventListener('click', async () => {
      const res = await criarClaNuvem(
        ui.nomeClaInput,
        ui.emblemaClaInput,
        personagem.nome
      );
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) ui.nomeClaInput = '';
      await carregarDadosSocial(ui, aoAtualizar);
    });

    createRow.append(inpNome, selEmblema, btnFundar);
    panel.appendChild(createRow);

    const missoesCla = document.createElement('div');
    missoesCla.className = 'tooltip-box';
    missoesCla.innerHTML = `
      <div class="tooltip-title">Missões Diárias do Clã (Cargos: Líder · Oficial · Membro)</div>
      <div class="tooltip-deltas">
        <span class="delta-chip">Diária 1: 50 abates coletivos</span>
        <span class="delta-chip">Diária 2: 500 Coroas para o cofre</span>
      </div>
    `;
    panel.appendChild(missoesCla);

    const list = document.createElement('div');
    list.className = 'slots-list';
    for (const c of ui.clas) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.innerHTML = `
        <div class="slot-meta">
          <strong>${c.emblema} ${c.nome}</strong>
          <span>XP do Clã: ${c.xp_cla}</span>
        </div>
      `;
      const btnEntrar = document.createElement('button');
      btnEntrar.type = 'button';
      btnEntrar.className = 'btn';
      btnEntrar.textContent = 'Solicitar entrada';
      btnEntrar.addEventListener('click', async () => {
        const res = await entrarClaNuvem(c, personagem.nome);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        await carregarDadosSocial(ui, aoAtualizar);
      });
      row.appendChild(btnEntrar);
      list.appendChild(row);
    }
    panel.appendChild(list);
  }

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  panel.appendChild(feedback);

  container.appendChild(panel);
}
