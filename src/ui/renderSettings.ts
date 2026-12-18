import {
  ATALHOS_PADRAO,
  ROTULOS_ATALHOS,
  criarConfiguracoesPadrao,
  salvarConfiguracoesLocais,
  type AcaoAtalhoId,
  type ConfiguracoesJogador,
  type NivelPrivacidade,
} from '../game/settings';
import {
  alterarSenhaNuvem,
  excluirContaEDadosNuvem,
  sairDaConta,
  salvarConfiguracoesNuvem,
} from './supabase';
import type { EstadoNuvemUi } from './renderCloud';

export type AbaConfiguracoes =
  | 'audio'
  | 'graficos'
  | 'interface'
  | 'controles'
  | 'privacidade'
  | 'conta';

export interface EstadoConfigUi {
  aba: AbaConfiguracoes;
  capturandoAtalho: AcaoAtalhoId | null;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoConfigUi(): EstadoConfigUi {
  return {
    aba: 'audio',
    capturandoAtalho: null,
    mensagem: '',
    erro: false,
  };
}

export function renderizarConfiguracoes(
  container: HTMLElement,
  cfg: ConfiguracoesJogador,
  ui: EstadoConfigUi,
  nuvem: EstadoNuvemUi,
  aoAplicar: () => void,
  aoApagarTudoLocal: () => void,
  aoSairDaConta?: () => void
): void {
  container.innerHTML = '';

  const salvar = () => {
    salvarConfiguracoesLocais(cfg);
    if (nuvem.usuario) {
      void salvarConfiguracoesNuvem(cfg as unknown as Record<string, unknown>);
    }
    aoAplicar();
  };

  const abas: Array<{ id: AbaConfiguracoes; label: string }> = [
    { id: 'audio', label: 'Áudio' },
    { id: 'graficos', label: 'Gráficos' },
    { id: 'interface', label: 'Interface' },
    { id: 'controles', label: 'Controles' },
    { id: 'privacidade', label: 'Privacidade' },
    { id: 'conta', label: 'Conta' },
  ];

  const tabsRow = document.createElement('div');
  tabsRow.className = 'tabs-row';
  for (const aba of abas) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.aba === aba.id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = aba.label;
    b.addEventListener('click', () => {
      ui.aba = aba.id;
      ui.capturandoAtalho = null;
      ui.mensagem = '';
      aoAplicar();
    });
    tabsRow.appendChild(b);
  }
  container.appendChild(tabsRow);

  if (ui.mensagem) {
    const fb = document.createElement('div');
    fb.className = ui.erro ? 'feedback error' : 'feedback ok';
    fb.textContent = ui.mensagem;
    container.appendChild(fb);
  }

  const panel = document.createElement('section');
  panel.className = 'panel';

  if (ui.aba === 'audio') {
    panel.innerHTML = `
      <div class="panel-header"><h2>Áudio</h2></div>
      <div class="slot-list">
        <label class="slot-row"><span>Volume geral (${cfg.audio.geral}%)</span><input id="cfg-aud-geral" type="range" min="0" max="100" value="${cfg.audio.geral}" /></label>
        <label class="slot-row"><span>Música (${cfg.audio.musica}%)</span><input id="cfg-aud-musica" type="range" min="0" max="100" value="${cfg.audio.musica}" /></label>
        <label class="slot-row"><span>Efeitos (${cfg.audio.efeitos}%)</span><input id="cfg-aud-efeitos" type="range" min="0" max="100" value="${cfg.audio.efeitos}" /></label>
        <label class="slot-row"><span>Interface (UI) (${cfg.audio.ui}%)</span><input id="cfg-aud-ui" type="range" min="0" max="100" value="${cfg.audio.ui}" /></label>
        <label class="slot-row"><span>Mudo quando a aba perder o foco</span><input id="cfg-aud-foco" type="checkbox" ${cfg.audio.mudoSemFoco ? 'checked' : ''} /></label>
      </div>
    `;
    panel.querySelector('#cfg-aud-geral')?.addEventListener('input', (e) => {
      cfg.audio.geral = Number((e.target as HTMLInputElement).value);
      salvar();
    });
    panel.querySelector('#cfg-aud-musica')?.addEventListener('input', (e) => {
      cfg.audio.musica = Number((e.target as HTMLInputElement).value);
      salvar();
    });
    panel.querySelector('#cfg-aud-efeitos')?.addEventListener('input', (e) => {
      cfg.audio.efeitos = Number((e.target as HTMLInputElement).value);
      salvar();
    });
    panel.querySelector('#cfg-aud-ui')?.addEventListener('input', (e) => {
      cfg.audio.ui = Number((e.target as HTMLInputElement).value);
      salvar();
    });
    panel.querySelector('#cfg-aud-foco')?.addEventListener('change', (e) => {
      cfg.audio.mudoSemFoco = (e.target as HTMLInputElement).checked;
      salvar();
    });
  } else if (ui.aba === 'graficos') {
    panel.innerHTML = `
      <div class="panel-header"><h2>Gráficos</h2></div>
      <div class="slot-list">
        <div class="slot-row">
          <span>Qualidade visual</span>
          <select id="cfg-gfx-qual" class="name-input">
            <option value="alta"${cfg.graficos.qualidade === 'alta' ? ' selected' : ''}>Alta (partículas e clima)</option>
            <option value="baixa"${cfg.graficos.qualidade === 'baixa' ? ' selected' : ''}>Baixa (sem partículas/luz)</option>
          </select>
        </div>
        <div class="slot-row">
          <span>Limite de FPS</span>
          <select id="cfg-gfx-fps" class="name-input">
            <option value="60"${cfg.graficos.fpsLimite === 60 ? ' selected' : ''}>60 FPS</option>
            <option value="30"${cfg.graficos.fpsLimite === 30 ? ' selected' : ''}>30 FPS (economia)</option>
          </select>
        </div>
        <label class="slot-row"><span>Mostrar nomes no mapa</span><input id="cfg-gfx-nomes" type="checkbox" ${cfg.graficos.mostrarNomes ? 'checked' : ''} /></label>
        <label class="slot-row"><span>Mostrar barras de HP</span><input id="cfg-gfx-hp" type="checkbox" ${cfg.graficos.mostrarHp ? 'checked' : ''} /></label>
        <label class="slot-row"><span>Mostrar números de dano</span><input id="cfg-gfx-dano" type="checkbox" ${cfg.graficos.mostrarDano ? 'checked' : ''} /></label>
        <label class="slot-row"><span>Mostrar outros jogadores</span><input id="cfg-gfx-outros" type="checkbox" ${cfg.graficos.mostrarOutrosJogadores ? 'checked' : ''} /></label>
        <label class="slot-row"><span>Esconder chapéu equipado</span><input id="cfg-gfx-chapeu" type="checkbox" ${cfg.graficos.esconderChapeu ? 'checked' : ''} /></label>
      </div>
    `;
    panel.querySelector('#cfg-gfx-qual')?.addEventListener('change', (e) => {
      cfg.graficos.qualidade = (e.target as HTMLSelectElement).value as 'alta' | 'baixa';
      salvar();
    });
    panel.querySelector('#cfg-gfx-fps')?.addEventListener('change', (e) => {
      cfg.graficos.fpsLimite = Number((e.target as HTMLSelectElement).value) as 30 | 60;
      salvar();
    });
    panel.querySelector('#cfg-gfx-nomes')?.addEventListener('change', (e) => {
      cfg.graficos.mostrarNomes = (e.target as HTMLInputElement).checked;
      salvar();
    });
    panel.querySelector('#cfg-gfx-hp')?.addEventListener('change', (e) => {
      cfg.graficos.mostrarHp = (e.target as HTMLInputElement).checked;
      salvar();
    });
    panel.querySelector('#cfg-gfx-dano')?.addEventListener('change', (e) => {
      cfg.graficos.mostrarDano = (e.target as HTMLInputElement).checked;
      salvar();
    });
    panel.querySelector('#cfg-gfx-outros')?.addEventListener('change', (e) => {
      cfg.graficos.mostrarOutrosJogadores = (e.target as HTMLInputElement).checked;
      salvar();
    });
    panel.querySelector('#cfg-gfx-chapeu')?.addEventListener('change', (e) => {
      cfg.graficos.esconderChapeu = (e.target as HTMLInputElement).checked;
      salvar();
    });
  } else if (ui.aba === 'interface') {
    panel.innerHTML = `
      <div class="panel-header"><h2>Interface</h2></div>
      <div class="slot-list">
        <label class="slot-row"><span>Escala da UI (${cfg.interface.escalaUi}%)</span><input id="cfg-ui-escala" type="range" min="80" max="130" step="5" value="${cfg.interface.escalaUi}" /></label>
        <label class="slot-row"><span>Tamanho do texto (${cfg.interface.tamanhoTexto}px)</span><input id="cfg-ui-texto" type="range" min="12" max="16" value="${cfg.interface.tamanhoTexto}" /></label>
        <div class="slot-row">
          <span>Posição do log de combate</span>
          <select id="cfg-ui-log" class="name-input">
            <option value="inferior-esquerdo"${cfg.interface.posicaoLog === 'inferior-esquerdo' ? ' selected' : ''}>Inferior esquerdo</option>
            <option value="superior-esquerdo"${cfg.interface.posicaoLog === 'superior-esquerdo' ? ' selected' : ''}>Abaixo do retrato</option>
          </select>
        </div>
        <label class="slot-row"><span>Tooltips rápidos</span><input id="cfg-ui-tip" type="checkbox" ${cfg.interface.tooltipsRapidos ? 'checked' : ''} /></label>
      </div>
    `;
    panel.querySelector('#cfg-ui-escala')?.addEventListener('input', (e) => {
      cfg.interface.escalaUi = Number((e.target as HTMLInputElement).value);
      salvar();
    });
    panel.querySelector('#cfg-ui-texto')?.addEventListener('input', (e) => {
      cfg.interface.tamanhoTexto = Number((e.target as HTMLInputElement).value);
      salvar();
    });
    panel.querySelector('#cfg-ui-log')?.addEventListener('change', (e) => {
      cfg.interface.posicaoLog = (e.target as HTMLSelectElement).value as
        | 'inferior-esquerdo'
        | 'superior-esquerdo';
      salvar();
    });
    panel.querySelector('#cfg-ui-tip')?.addEventListener('change', (e) => {
      cfg.interface.tooltipsRapidos = (e.target as HTMLInputElement).checked;
      salvar();
    });
  } else if (ui.aba === 'controles') {
    panel.innerHTML = `<div class="panel-header"><h2>Controles</h2><button type="button" class="btn" id="btn-cfg-reset-keys">Restaurar padrão</button></div>`;
    const list = document.createElement('div');
    list.className = 'slot-list';
    for (const acao of Object.keys(ATALHOS_PADRAO) as AcaoAtalhoId[]) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      const cap = ui.capturandoAtalho === acao;
      row.innerHTML = `<span>${ROTULOS_ATALHOS[acao]}</span>`;
      const btnKey = document.createElement('button');
      btnKey.type = 'button';
      btnKey.className = cap ? 'btn btn-tab active' : 'btn';
      btnKey.textContent = cap
        ? 'Aperte uma tecla...'
        : cfg.controles[acao].toUpperCase();
      btnKey.addEventListener('click', () => {
        ui.capturandoAtalho = acao;
        aoAplicar();
      });
      row.appendChild(btnKey);
      list.appendChild(row);
    }
    panel.appendChild(list);
    panel.querySelector('#btn-cfg-reset-keys')?.addEventListener('click', () => {
      cfg.controles = { ...criarConfiguracoesPadrao().controles };
      ui.capturandoAtalho = null;
      ui.mensagem = 'Atalhos restaurados para o padrão.';
      ui.erro = false;
      salvar();
    });
  } else if (ui.aba === 'privacidade') {
    const opts = (val: NivelPrivacidade) => `
      <option value="todos"${val === 'todos' ? ' selected' : ''}>Todos</option>
      <option value="amigos"${val === 'amigos' ? ' selected' : ''}>Amigos</option>
      <option value="ninguem"${val === 'ninguem' ? ' selected' : ''}>Ninguém</option>
    `;
    panel.innerHTML = `
      <div class="panel-header"><h2>Privacidade</h2></div>
      <div class="slot-list">
        <div class="slot-row"><span>Convites de Grupo</span><select id="cfg-priv-grupo" class="name-input">${opts(cfg.privacidade.convitesGrupo)}</select></div>
        <div class="slot-row"><span>Convites de Guilda</span><select id="cfg-priv-guilda" class="name-input">${opts(cfg.privacidade.convitesGuilda)}</select></div>
        <div class="slot-row"><span>Pedidos de Troca</span><select id="cfg-priv-troca" class="name-input">${opts(cfg.privacidade.convitesTroca)}</select></div>
        <div class="slot-row"><span>Receber Sussurros</span><select id="cfg-priv-wisp" class="name-input"><option value="todos"${cfg.privacidade.sussurros === 'todos' ? ' selected' : ''}>Todos</option><option value="amigos"${cfg.privacidade.sussurros === 'amigos' ? ' selected' : ''}>Somente amigos</option></select></div>
        <label class="slot-row"><span>Aparecer online</span><input id="cfg-priv-online" type="checkbox" ${cfg.privacidade.aparecerOnline ? 'checked' : ''} /></label>
        <label class="slot-row"><span>Ocultar cartas no Perfil público</span><input id="cfg-priv-cartas" type="checkbox" ${cfg.privacidade.esconderCartasPerfil ? 'checked' : ''} /></label>
      </div>
    `;
    panel.querySelector('#cfg-priv-grupo')?.addEventListener('change', (e) => {
      cfg.privacidade.convitesGrupo = (e.target as HTMLSelectElement).value as NivelPrivacidade;
      salvar();
    });
    panel.querySelector('#cfg-priv-guilda')?.addEventListener('change', (e) => {
      cfg.privacidade.convitesGuilda = (e.target as HTMLSelectElement).value as NivelPrivacidade;
      salvar();
    });
    panel.querySelector('#cfg-priv-troca')?.addEventListener('change', (e) => {
      cfg.privacidade.convitesTroca = (e.target as HTMLSelectElement).value as NivelPrivacidade;
      salvar();
    });
    panel.querySelector('#cfg-priv-wisp')?.addEventListener('change', (e) => {
      cfg.privacidade.sussurros = (e.target as HTMLSelectElement).value as 'todos' | 'amigos';
      salvar();
    });
    panel.querySelector('#cfg-priv-online')?.addEventListener('change', (e) => {
      cfg.privacidade.aparecerOnline = (e.target as HTMLInputElement).checked;
      salvar();
    });
    panel.querySelector('#cfg-priv-cartas')?.addEventListener('change', (e) => {
      cfg.privacidade.esconderCartasPerfil = (e.target as HTMLInputElement).checked;
      salvar();
    });
  } else {
    const email = nuvem.usuario?.email ?? 'Modo offline (sem e-mail vinculado)';
    panel.innerHTML = `
      <div class="panel-header"><h2>Conta & Dados (LGPD)</h2></div>
      <div class="slot-list">
        <div class="slot-row"><span>E-mail</span><strong>${email}</strong></div>
        <div class="slot-row">
          <span>Trocar senha</span>
          <div class="slot-buttons">
            <input id="cfg-nova-senha" type="password" class="name-input" placeholder="Nova senha (6+ chars)" />
            <button type="button" class="btn" id="btn-cfg-senha"${nuvem.usuario ? '' : ' disabled'}>Alterar</button>
          </div>
        </div>
        <div class="slot-row">
          <span>Sessão</span>
          <button type="button" class="btn" id="btn-cfg-sair"${nuvem.usuario ? '' : ' disabled'}>Sair</button>
        </div>
        <div class="slot-row">
          <span style="color:#ff8f8f">Excluir conta e todos os dados (LGPD)</span>
          <button type="button" class="btn" id="btn-cfg-excluir-lgpd" style="border-color:#e8505b;color:#ff8f8f">Excluir tudo</button>
        </div>
      </div>
    `;
    panel.querySelector('#btn-cfg-senha')?.addEventListener('click', async () => {
      const inp = panel.querySelector('#cfg-nova-senha') as HTMLInputElement;
      if (inp.value.length < 6) {
        ui.mensagem = 'A nova senha precisa de pelo menos 6 caracteres.';
        ui.erro = true;
        aoAplicar();
        return;
      }
      const res = await alterarSenhaNuvem(inp.value);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAplicar();
    });
    panel.querySelector('#btn-cfg-sair')?.addEventListener('click', async () => {
      await sairDaConta();
      nuvem.usuario = null;
      nuvem.personagens = [];
      nuvem.personagemAtivoId = null;
      ui.mensagem = 'Sessão encerrada.';
      ui.erro = false;
      if (aoSairDaConta) {
        aoSairDaConta();
      } else {
        aoAplicar();
      }
    });
    panel.querySelector('#btn-cfg-excluir-lgpd')?.addEventListener('click', async () => {
      if (nuvem.usuario) {
        await excluirContaEDadosNuvem();
        nuvem.usuario = null;
        nuvem.personagens = [];
        nuvem.personagemAtivoId = null;
      }
      aoApagarTudoLocal();
    });
  }

  container.appendChild(panel);
}
