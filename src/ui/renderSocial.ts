import {
  LIMITE_MENSAGENS_POR_MINUTO,
  parsearComandoChat,
  validarMensagemChat,
  verificarLimiteChat,
  type CanalChat,
} from '../game/chatFilter';
import type { SaveJogo } from '../game/save';
import {
  CONSTRUCOES_GUILDA,
  bonusConstrucoesGuilda,
  construirOuMelhorarBase,
  criarEstadoBaseGuildaPadrao,
  doarCoroasCofreGuilda,
  type ConstrucaoGuildaId,
} from '../game/guildBase';
import {
  criarGuerraGuildasPadrao,
  horarioGuerraGuildasBrt,
  inscreverGuildaGuerra,
  registrarDanoCristal,
  type EstadoGuerraGuildas,
} from '../game/guildWar';
import { obterSemanaBrasiliaIso } from '../game/raids';
import {
  expulsarMembroGrupo,
  passarLiderancaGrupo,
  type GrupoAtivo,
} from '../game/party';
import {
  adicionarAmigoPorNickNuvem,
  bloquearNickNuvem,
  criarClaNuvem,
  criarGrupoNuvem,
  denunciarJogadorNuvem,
  entrarClaNuvem,
  entrarGrupoNuvem,
  enviarMensagemChatNuvem,
  enviarSussurroNuvem,
  listarAmigosNuvem,
  listarClasNuvem,
  listarGruposNuvem,
  listarMensagensChat,
  listarSussurrosNuvem,
  removerAmigoNuvem,
  responderPedidoAmigoNuvem,
  supabaseConfigurado,
  type AmigoNuvem,
  type ClaNuvem,
  type GrupoNuvem,
  type MensagemChatNuvem,
  type PresencaJogadorOnline,
  type SussurroNuvem,
} from './supabase';

export interface EstadoSocialUi {
  subAba: 'chat' | 'amigos' | 'grupo' | 'cla';
  canalChat: CanalChat;
  mensagensPorCanal: Record<CanalChat, MensagemChatNuvem[]>;
  timestampsEnvio: number[];
  ultimoEnvioMs: number;
  ultimaMensagem: string;
  textoChat: string;
  grupos: GrupoNuvem[];
  clas: ClaNuvem[];
  amigos: AmigoNuvem[];
  sussurros: SussurroNuvem[];
  presencaOnline: Record<string, PresencaJogadorOnline>;
  ignorados: string[];
  ultimoSussurroDe: string | null;
  nickMenuAberto: string | null;
  nickAmigoInput: string;
  nomeClaInput: string;
  emblemaClaInput: string;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoSocialUi(): EstadoSocialUi {
  return {
    subAba: 'chat',
    canalChat: 'tudo',
    mensagensPorCanal: {
      tudo: [],
      global: [],
      comercio: [],
      cla: [],
      grupo: [],
      sussurro: [],
    },
    timestampsEnvio: [],
    ultimoEnvioMs: 0,
    ultimaMensagem: '',
    textoChat: '',
    grupos: [],
    clas: [],
    amigos: [],
    sussurros: [],
    presencaOnline: {},
    ignorados: [],
    ultimoSussurroDe: null,
    nickMenuAberto: null,
    nickAmigoInput: '',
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
  const canalBusca =
    ui.canalChat === 'tudo' || ui.canalChat === 'sussurro'
      ? 'global'
      : ui.canalChat;
  const [msgs, grps, clas, amigos, sussurros] = await Promise.all([
    listarMensagensChat(canalBusca),
    listarGruposNuvem(),
    listarClasNuvem(),
    listarAmigosNuvem(),
    listarSussurrosNuvem(),
  ]);
  ui.mensagensPorCanal[canalBusca] = msgs;
  ui.grupos = grps;
  ui.clas = clas;
  ui.amigos = amigos;
  ui.sussurros = sussurros;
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
  aoAtualizar: () => void,
  callbacks?: {
    aoVerPerfil?: (nick: string) => void;
    aoConvidarGrupo?: (nick: string) => void;
    aoIniciarTroca?: (nick: string) => void;
    grupoAtivo?: GrupoAtivo | null;
    aoSairGrupo?: () => void;
  }
): void {
  container.innerHTML = '';
  const { personagem } = save;

  const panel = document.createElement('section');
  panel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';
  header.innerHTML = `<h2>Social — Chat, Amigos, Grupo e Clã</h2>`;

  const subTabs = document.createElement('div');
  subTabs.className = 'nav-tabs';
  const abas: Array<{ id: EstadoSocialUi['subAba']; label: string }> = [
    { id: 'chat', label: 'Chat' },
    { id: 'amigos', label: `Amigos (${ui.amigos.filter((a) => a.status === 'accepted').length})` },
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
      { id: 'tudo', label: 'Tudo' },
      { id: 'global', label: 'Global' },
      { id: 'comercio', label: 'Comércio' },
      { id: 'grupo', label: 'Grupo' },
      { id: 'cla', label: 'Guilda' },
      { id: 'sussurro', label: 'Sussurros' },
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
    const msgs: MensagemChatNuvem[] =
      ui.canalChat === 'tudo'
        ? [
            ...ui.mensagensPorCanal.global,
            ...ui.mensagensPorCanal.comercio,
            ...ui.mensagensPorCanal.grupo,
            ...ui.mensagensPorCanal.cla,
            ...ui.sussurros.map((s) => ({
              id: s.id,
              canal: 'sussurro' as CanalChat,
              sender_name: `${s.sender_nick} → ${s.receiver_nick}`,
              mensagem: s.mensagem,
              created_at: s.created_at,
            })),
          ].sort((a, b) => a.created_at.localeCompare(b.created_at))
        : ui.canalChat === 'sussurro'
          ? ui.sussurros.map((s) => ({
              id: s.id,
              canal: 'sussurro' as CanalChat,
              sender_name: `${s.sender_nick} → ${s.receiver_nick}`,
              mensagem: s.mensagem,
              created_at: s.created_at,
            }))
          : ui.mensagensPorCanal[ui.canalChat];

    const filtradas = msgs.filter(
      (m) =>
        !ui.ignorados.includes(
          m.sender_name.replace('[VIP] ', '').split(' → ')[0]
        )
    );

    if (filtradas.length === 0) {
      const p = document.createElement('div');
      p.className = 'log-line';
      p.textContent = 'Nenhuma mensagem neste canal ainda.';
      log.appendChild(p);
    } else {
      for (const m of filtradas) {
        const p = document.createElement('div');
        p.className = 'log-line';
        if (m.sender_name.startsWith('[VIP]')) {
          p.style.color = '#f5b942';
        } else if (m.canal === 'sussurro') {
          p.style.color = '#e0aaff';
        }
        const nickLimpo = m.sender_name.replace('[VIP] ', '').split(' → ')[0];
        const btnNick = document.createElement('button');
        btnNick.type = 'button';
        btnNick.style.cssText =
          'background:none;border:none;padding:0;color:inherit;font:inherit;font-weight:700;cursor:pointer;text-decoration:underline';
        btnNick.textContent = `[${m.sender_name}]`;
        btnNick.addEventListener('click', () => {
          ui.nickMenuAberto = ui.nickMenuAberto === nickLimpo ? null : nickLimpo;
          aoAtualizar();
        });
        p.append(btnNick, document.createTextNode(`: ${m.mensagem}`));
        log.appendChild(p);
      }
    }
    panel.appendChild(log);

    if (ui.nickMenuAberto) {
      const alvo = ui.nickMenuAberto;
      const menu = document.createElement('div');
      menu.className = 'tooltip-box';
      menu.style.marginBottom = '6px';
      menu.innerHTML = `<div class="tooltip-title">Ações para ${alvo}</div>`;
      const rowA = document.createElement('div');
      rowA.className = 'slot-buttons';
      const acoes: Array<{ label: string; fn: () => void }> = [
        {
          label: 'Sussurrar',
          fn: () => {
            ui.textoChat = `/w ${alvo} `;
            ui.nickMenuAberto = null;
            aoAtualizar();
          },
        },
        {
          label: 'Ver perfil',
          fn: () => {
            ui.nickMenuAberto = null;
            callbacks?.aoVerPerfil?.(alvo);
          },
        },
        {
          label: 'Convidar',
          fn: () => {
            ui.nickMenuAberto = null;
            callbacks?.aoConvidarGrupo?.(alvo);
          },
        },
        {
          label: 'Trocar',
          fn: () => {
            ui.nickMenuAberto = null;
            callbacks?.aoIniciarTroca?.(alvo);
          },
        },
        {
          label: 'Adicionar amigo',
          fn: () => {
            void adicionarAmigoPorNickNuvem(alvo).then((r) => {
              ui.mensagem = r.mensagem;
              ui.erro = !r.sucesso;
              ui.nickMenuAberto = null;
              aoAtualizar();
            });
          },
        },
        {
          label: 'Ignorar',
          fn: () => {
            if (!ui.ignorados.includes(alvo)) ui.ignorados.push(alvo);
            ui.mensagem = `${alvo} ignorado nesta sessão.`;
            ui.erro = false;
            ui.nickMenuAberto = null;
            aoAtualizar();
          },
        },
        {
          label: 'Denunciar',
          fn: () => {
            void denunciarJogadorNuvem(alvo, 'Comportamento inadequado no chat').then(
              (r) => {
                ui.mensagem = r.mensagem;
                ui.erro = !r.sucesso;
                ui.nickMenuAberto = null;
                aoAtualizar();
              }
            );
          },
        },
      ];
      for (const a of acoes) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn';
        b.style.fontSize = '11px';
        b.textContent = a.label;
        b.addEventListener('click', a.fn);
        rowA.appendChild(b);
      }
      menu.appendChild(rowA);
      panel.appendChild(menu);
    }

    const sendRow = document.createElement('div');
    sendRow.className = 'actions-row';

    const inp = document.createElement('input');
    inp.id = 'social-chat-input';
    inp.type = 'text';
    inp.maxLength = 200;
    inp.className = 'name-input';
    inp.style.flex = '1';
    inp.placeholder = `Escreva em ${ui.canalChat} (ou /w nick, /r, /g, /p, /convidar, /ignorar)...`;
    inp.value = ui.textoChat;
    inp.addEventListener('input', () => {
      ui.textoChat = inp.value;
    });

    const btnEnviar = document.createElement('button');
    btnEnviar.type = 'button';
    btnEnviar.className = 'btn btn-tab active';
    btnEnviar.textContent = 'Enviar';
    btnEnviar.addEventListener('click', async () => {
      const cmd = parsearComandoChat(ui.textoChat);
      if (cmd.tipo === 'ignorar') {
        if (!ui.ignorados.includes(cmd.nick)) ui.ignorados.push(cmd.nick);
        ui.textoChat = '';
        ui.mensagem = `${cmd.nick} ignorado.`;
        ui.erro = false;
        aoAtualizar();
        return;
      }
      if (cmd.tipo === 'convidar') {
        ui.textoChat = '';
        callbacks?.aoConvidarGrupo?.(cmd.nick);
        return;
      }

      const canalAlvo: CanalChat =
        cmd.tipo === 'guilda'
          ? 'cla'
          : cmd.tipo === 'grupo'
            ? 'grupo'
            : cmd.tipo === 'sussurro' || cmd.tipo === 'responder'
              ? 'sussurro'
              : ui.canalChat === 'tudo'
                ? 'global'
                : ui.canalChat;
      const textoBase = cmd.mensagem;

      const lim = verificarLimiteChat(ui.timestampsEnvio, Date.now());
      if (!lim.permitido) {
        ui.mensagem = `Limite de ${LIMITE_MENSAGENS_POR_MINUTO} mensagens por minuto atingido.`;
        ui.erro = true;
        aoAtualizar();
        return;
      }
      const val = validarMensagemChat(
        canalAlvo,
        textoBase,
        ui.ultimoEnvioMs,
        ui.ultimaMensagem,
        Date.now()
      );
      if (!val.permitido) {
        ui.mensagem = val.motivo ?? 'Mensagem bloqueada.';
        ui.erro = true;
        aoAtualizar();
        return;
      }

      ui.timestampsEnvio = lim.proximosTimestamps;
      ui.ultimoEnvioMs = Date.now();
      ui.ultimaMensagem = textoBase.trim();
      ui.textoChat = '';

      if (cmd.tipo === 'sussurro' || cmd.tipo === 'responder') {
        const dest =
          cmd.tipo === 'sussurro' ? cmd.nick : ui.ultimoSussurroDe ?? '';
        if (!dest) {
          ui.mensagem = 'Ninguém para responder com /r ainda.';
          ui.erro = true;
          aoAtualizar();
          return;
        }
        if (supabaseConfigurado()) {
          const r = await enviarSussurroNuvem(
            personagem.nome,
            dest,
            val.mensagemLimpa
          );
          ui.mensagem = r.mensagem;
          ui.erro = !r.sucesso;
          await carregarDadosSocial(ui, aoAtualizar);
        } else {
          ui.sussurros.push({
            id: `local-${Date.now()}`,
            sender_user_id: 'local',
            sender_nick: personagem.nome,
            receiver_user_id: 'dest',
            receiver_nick: dest,
            mensagem: val.mensagemLimpa,
            created_at: new Date().toISOString(),
          });
          ui.mensagem = `Sussurro local para ${dest}.`;
          ui.erro = false;
          aoAtualizar();
        }
        return;
      }

      const nomeRemetente = save.isVip
        ? `[VIP] ${personagem.nome}`
        : personagem.nome;

      if (supabaseConfigurado()) {
        const res = await enviarMensagemChatNuvem(
          canalAlvo,
          nomeRemetente,
          val.mensagemLimpa
        );
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        if (res.sucesso) {
          await carregarDadosSocial(ui, aoAtualizar);
        }
      } else {
        ui.mensagensPorCanal[canalAlvo].push({
          id: `local-${Date.now()}`,
          canal: canalAlvo,
          sender_name: nomeRemetente,
          mensagem: val.mensagemLimpa,
          created_at: new Date().toISOString(),
        });
        ui.mensagem = 'Mensagem enviada (modo local).';
        ui.erro = false;
        aoAtualizar();
      }
    });

    sendRow.append(inp, btnEnviar);
    panel.appendChild(sendRow);
  } else if (ui.subAba === 'amigos') {
    const addRow = document.createElement('div');
    addRow.className = 'actions-row';
    const inpAm = document.createElement('input');
    inpAm.type = 'text';
    inpAm.className = 'name-input';
    inpAm.placeholder = 'Nick do jogador para adicionar...';
    inpAm.value = ui.nickAmigoInput;
    inpAm.addEventListener('input', () => {
      ui.nickAmigoInput = inpAm.value;
    });
    const btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'btn btn-tab active';
    btnAdd.textContent = 'Adicionar';
    btnAdd.addEventListener('click', async () => {
      const r = await adicionarAmigoPorNickNuvem(ui.nickAmigoInput);
      ui.mensagem = r.mensagem;
      ui.erro = !r.sucesso;
      ui.nickAmigoInput = '';
      await carregarDadosSocial(ui, aoAtualizar);
    });
    const btnBlk = document.createElement('button');
    btnBlk.type = 'button';
    btnBlk.className = 'btn';
    btnBlk.textContent = 'Bloquear';
    btnBlk.addEventListener('click', async () => {
      const r = await bloquearNickNuvem(ui.nickAmigoInput);
      ui.mensagem = r.mensagem;
      ui.erro = !r.sucesso;
      ui.nickAmigoInput = '';
      await carregarDadosSocial(ui, aoAtualizar);
    });
    addRow.append(inpAm, btnAdd, btnBlk);
    panel.appendChild(addRow);

    const ordenados = [...ui.amigos].sort((a, b) => {
      const onA = ui.presencaOnline[a.friend_user_id]?.online ? 1 : 0;
      const onB = ui.presencaOnline[b.friend_user_id]?.online ? 1 : 0;
      return onB - onA;
    });

    const list = document.createElement('div');
    list.className = 'slot-list';
    if (ordenados.length === 0) {
      list.innerHTML = '<div class="bot-hint">Nenhum amigo ou pedido ainda.</div>';
    } else {
      for (const am of ordenados) {
        const pres = ui.presencaOnline[am.friend_user_id];
        const row = document.createElement('div');
        row.className = 'slot-row';
        const statusTxt =
          am.status === 'pending'
            ? 'Pedido pendente'
            : am.status === 'blocked'
              ? 'Bloqueado'
              : pres?.online
                ? `Online · ${pres.mapa} · Nv.${pres.nivel}`
                : 'Offline';
        row.innerHTML = `<div class="slot-meta"><strong>${am.friend_nick}</strong><span>${statusTxt}</span></div>`;
        const btns = document.createElement('div');
        btns.className = 'slot-buttons';
        if (am.status === 'pending') {
          const bAc = document.createElement('button');
          bAc.type = 'button';
          bAc.className = 'btn btn-tab active';
          bAc.textContent = 'Aceitar';
          bAc.addEventListener('click', async () => {
            await responderPedidoAmigoNuvem(am.id, true);
            await carregarDadosSocial(ui, aoAtualizar);
          });
          const bRec = document.createElement('button');
          bRec.type = 'button';
          bRec.className = 'btn';
          bRec.textContent = 'Recusar';
          bRec.addEventListener('click', async () => {
            await responderPedidoAmigoNuvem(am.id, false);
            await carregarDadosSocial(ui, aoAtualizar);
          });
          btns.append(bAc, bRec);
        } else {
          const bRem = document.createElement('button');
          bRem.type = 'button';
          bRem.className = 'btn';
          bRem.textContent = 'Remover';
          bRem.addEventListener('click', async () => {
            await removerAmigoNuvem(am.id);
            await carregarDadosSocial(ui, aoAtualizar);
          });
          btns.appendChild(bRem);
        }
        row.appendChild(btns);
        list.appendChild(row);
      }
    }
    panel.appendChild(list);
  } else if (ui.subAba === 'grupo') {
    const info = document.createElement('div');
    info.className = 'tooltip-box';
    info.innerHTML = `
      <div class="tooltip-title">Grupos (máx. 6 jogadores · +10% XP por membro no mesmo mapa, até +50%)</div>
      <div>Postura atual no Bot: <strong>${save.configBot.grupo?.postura ?? 'dano'}</strong> · Seguir líder: <strong>${
        save.configBot.grupo?.seguirLider ? 'Sim' : 'Não'
      }</strong></div>
    `;
    panel.appendChild(info);

    if (callbacks?.grupoAtivo) {
      const grp = callbacks.grupoAtivo;
      const boxAtivo = document.createElement('div');
      boxAtivo.className = 'tooltip-box';
      boxAtivo.style.marginBottom = '8px';
      boxAtivo.innerHTML = `<div class="tooltip-title">Seu Grupo (${grp.membros.length}/6) · Líder: ${grp.liderNick}</div>`;
      const rowOpt = document.createElement('div');
      rowOpt.className = 'slot-buttons';
      rowOpt.style.marginBottom = '6px';
      const btnDiv = document.createElement('button');
      btnDiv.type = 'button';
      btnDiv.className = grp.dividirCoroas ? 'btn btn-tab active' : 'btn';
      btnDiv.textContent = `Dividir Coroas: ${grp.dividirCoroas ? 'Sim' : 'Não'}`;
      btnDiv.addEventListener('click', () => {
        grp.dividirCoroas = !grp.dividirCoroas;
        aoAtualizar();
      });
      const btnSair = document.createElement('button');
      btnSair.type = 'button';
      btnSair.className = 'btn';
      btnSair.textContent = 'Sair do grupo';
      btnSair.addEventListener('click', () => {
        callbacks.aoSairGrupo?.();
      });
      rowOpt.append(btnDiv, btnSair);
      boxAtivo.appendChild(rowOpt);

      for (const m of grp.membros) {
        const r = document.createElement('div');
        r.className = 'slot-row';
        r.innerHTML = `<div class="slot-meta"><strong>${m.ehLider ? '👑 ' : ''}${m.nick} (Nv.${m.nivel})</strong><span>HP ${m.hp}/${m.hpMax} · ${m.mapaId}</span></div>`;
        if (grp.liderNick === personagem.nome && m.nick !== personagem.nome) {
          const bWrap = document.createElement('div');
          bWrap.className = 'slot-buttons';
          const bLider = document.createElement('button');
          bLider.type = 'button';
          bLider.className = 'btn';
          bLider.textContent = 'Passar líder';
          bLider.addEventListener('click', () => {
            const res = passarLiderancaGrupo(grp, personagem.nome, m.nick);
            ui.mensagem = res.mensagem;
            ui.erro = !res.sucesso;
            aoAtualizar();
          });
          const bKick = document.createElement('button');
          bKick.type = 'button';
          bKick.className = 'btn';
          bKick.textContent = 'Expulsar';
          bKick.addEventListener('click', () => {
            const res = expulsarMembroGrupo(grp, personagem.nome, m.nick);
            ui.mensagem = res.mensagem;
            ui.erro = !res.sucesso;
            aoAtualizar();
          });
          bWrap.append(bLider, bKick);
          r.appendChild(bWrap);
        }
        boxAtivo.appendChild(r);
      }
      panel.appendChild(boxAtivo);
    }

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

    if (!save.baseGuilda) {
      save.baseGuilda = criarEstadoBaseGuildaPadrao();
    }
    const baseG = save.baseGuilda;
    const bonusG = bonusConstrucoesGuilda(baseG);
    const baseBox = document.createElement('div');
    baseBox.className = 'panel';
    baseBox.style.marginTop = '8px';
    baseBox.innerHTML = `
      <div class="panel-header">
        <h3>${baseG.emblema.icone} Base da Guilda (Nv. ${baseG.nivel}/10)</h3>
        <span class="points-pill">Cofre: ${baseG.coroasCofre.toLocaleString('pt-BR')} Coroas · +${bonusG.xpPercent}% XP</span>
      </div>
      <div class="bar-track" style="height:6px;margin-bottom:8px"><div class="bar-fill bar-xp" style="width:${Math.min(100, Math.round((baseG.xp / Math.max(1, baseG.xpProximo)) * 100))}%"></div></div>
    `;
    const rowDoar = document.createElement('div');
    rowDoar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px';
    for (const q of [500, 2000]) {
      const bDoar = document.createElement('button');
      bDoar.type = 'button';
      bDoar.className = 'btn';
      bDoar.textContent = `Doar ${q} Coroas`;
      bDoar.disabled = personagem.coroas < q;
      bDoar.addEventListener('click', () => {
        const r = doarCoroasCofreGuilda(personagem, baseG, q);
        ui.mensagem = r.mensagem;
        ui.erro = !r.sucesso;
        aoAtualizar();
      });
      rowDoar.appendChild(bDoar);
    }
    baseBox.appendChild(rowDoar);

    for (const cid of Object.keys(CONSTRUCOES_GUILDA) as ConstrucaoGuildaId[]) {
      const def = CONSTRUCOES_GUILDA[cid];
      const nv = baseG.construcoes[cid] ?? 0;
      const custo = def.custoBaseCoroas * (nv + 1);
      const rC = document.createElement('div');
      rC.className = 'slot-row';
      rC.innerHTML = `<div class="slot-meta"><strong>${def.nome} (Nv. ${nv}/5)</strong><span>${def.efeito}</span></div>`;
      const bUp = document.createElement('button');
      bUp.type = 'button';
      bUp.className = 'btn';
      bUp.textContent = nv >= 5 ? 'Máximo' : `Construir (${custo})`;
      bUp.disabled = nv >= 5 || baseG.coroasCofre < custo;
      bUp.addEventListener('click', () => {
        const res = construirOuMelhorarBase(baseG, cid);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      rC.appendChild(bUp);
      baseBox.appendChild(rC);
    }
    panel.appendChild(baseBox);

    // E13: Guerra de Guildas (Fortaleza de Aurora — Sábados 20h-21h BRT)
    const guerraKey = obterSemanaBrasiliaIso();
    const guerraEstado: EstadoGuerraGuildas =
      (window as unknown as { __guerraGuildas?: EstadoGuerraGuildas }).__guerraGuildas ??
      criarGuerraGuildasPadrao(guerraKey);
    (window as unknown as { __guerraGuildas?: EstadoGuerraGuildas }).__guerraGuildas =
      guerraEstado;
    const hrGuerra = horarioGuerraGuildasBrt();
    const guerraBox = document.createElement('div');
    guerraBox.className = 'panel';
    guerraBox.style.marginTop = '8px';
    guerraBox.innerHTML = `
      <div class="panel-header">
        <h3>⚔ Guerra de Guildas — Fortaleza de Aurora</h3>
        <span class="points-pill">${hrGuerra.emGuerra ? 'AO VIVO (20h–21h BRT)' : 'Sábados 20h–21h BRT'}</span>
      </div>
      <div class="bot-hint" style="margin-bottom:6px">5 Cristais disputados · Guilda vencedora ganha +10% XP por 1 semana.</div>
    `;
    const btnInscr = document.createElement('button');
    btnInscr.type = 'button';
    btnInscr.className = 'btn';
    const minhaGuildaId = ui.clas[0]?.id ?? 'guilda-local';
    const jaInscrita = guerraEstado.inscritas.includes(minhaGuildaId);
    btnInscr.textContent = jaInscrita
      ? 'Guilda Inscrita ✓'
      : `Inscrever Guilda (Nv. ${baseG.nivel}/3+)`;
    btnInscr.disabled = jaInscrita;
    btnInscr.addEventListener('click', () => {
      const r = inscreverGuildaGuerra(guerraEstado, minhaGuildaId, baseG.nivel);
      ui.mensagem = r.mensagem;
      ui.erro = !r.sucesso;
      aoAtualizar();
    });
    guerraBox.appendChild(btnInscr);

    for (const cr of guerraEstado.cristais) {
      const rowCr = document.createElement('div');
      rowCr.className = 'slot-row';
      rowCr.innerHTML = `<div class="slot-meta"><strong>${cr.nome}</strong><span>HP: ${cr.hpAtual.toLocaleString('pt-BR')} · Controle: ${cr.controladoPorGuildaId ?? 'Neutro'}</span></div>`;
      const bAtk = document.createElement('button');
      bAtk.type = 'button';
      bAtk.className = 'btn';
      bAtk.textContent = 'Atacar';
      bAtk.addEventListener('click', () => {
        const dano = registrarDanoCristal(guerraEstado, cr.id, minhaGuildaId, personagem, 1500);
        ui.mensagem = `Causou ${dano} de dano em ${cr.nome}!`;
        ui.erro = false;
        aoAtualizar();
      });
      rowCr.appendChild(bAtk);
      guerraBox.appendChild(rowCr);
    }
    panel.appendChild(guerraBox);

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
