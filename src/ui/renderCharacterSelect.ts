import { gerarSugestoesNick, validarNick } from '../game/chatFilter';
import {
  PALETAS_CABELO,
  PALETAS_ROUPA,
  VISUAIS_APRENDIZ,
  montarFiltroPaleta,
  obterArteClasse,
} from '../game/data/arte';
import { CATALOGO_CLASSES } from '../game/data/classes';
import { buscarMapaPorId } from '../game/data/maps';
import type { ClasseId } from '../game/types';
import { desenharAtorNinja, type Direcao4 } from './art/ninjaArt';
import type { SaveJogo } from '../game/save';
import {
  sugerirNicksLivresNuvem,
  verificarNickDisponivelNuvem,
  type PersonagemNuvem,
} from './supabase';

export interface EstadoCriacaoPersonagem {
  passo: 1 | 2 | 3;
  visualId: string;
  paletaCabelo: string;
  paletaRoupa: string;
  nome: string;
  caminhoClasse: ClasseId;
  nickStatus: 'vazio' | 'checando' | 'disponivel' | 'em_uso' | 'invalido';
  nickMensagem: string;
  sugestoes: string[];
  direcaoPreview: Direcao4;
}

export function criarEstadoCriacaoPadrao(): EstadoCriacaoPersonagem {
  return {
    passo: 1,
    visualId: VISUAIS_APRENDIZ[0].id,
    paletaCabelo: 'padrao',
    paletaRoupa: 'padrao',
    nome: '',
    caminhoClasse: 'espadachim',
    nickStatus: 'vazio',
    nickMensagem: '',
    sugestoes: [],
    direcaoPreview: 0,
  };
}

export interface SlotPersonagemLocal {
  id: string;
  save: SaveJogo;
}

const CHAVE_SLOTS_LOCAIS = 'reinos_aurora_slots_v1';

export function carregarSlotsLocais(saveAtual: SaveJogo): SlotPersonagemLocal[] {
  try {
    const raw = localStorage.getItem(CHAVE_SLOTS_LOCAIS);
    if (raw) {
      const parsed = JSON.parse(raw) as SlotPersonagemLocal[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 4);
    }
  } catch {
    // ignore
  }
  return [{ id: 'local-1', save: saveAtual }];
}

export function salvarSlotsLocais(slots: SlotPersonagemLocal[]): void {
  try {
    localStorage.setItem(CHAVE_SLOTS_LOCAIS, JSON.stringify(slots.slice(0, 4)));
  } catch {
    // ignore
  }
}

const PRIMEIRAS_CLASSES: ClasseId[] = [
  'espadachim',
  'arcanista',
  'batedor',
  'trapaceiro',
  'clerigo',
  'mercador',
];

function desenharPreviewSprite(
  canvas: HTMLCanvasElement,
  classe: ClasseId,
  visualId: string | undefined,
  paletaCabelo: string | undefined,
  paletaRoupa: string | undefined,
  direcao: Direcao4,
  escala: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  desenharAtorNinja(ctx, {
    tipo: 'classe',
    id: classe,
    visualAprendizId: visualId,
    paletaFiltro: montarFiltroPaleta(paletaCabelo, paletaRoupa),
    x: canvas.width / 2,
    y: canvas.height * 0.68,
    direcao,
    anim: 'parado',
    tempoSeg: performance.now() / 1000,
    escala,
  });
}

export function renderizarTelaSeusPersonagens(
  viewport: HTMLElement,
  opcoes: {
    online: boolean;
    personagensNuvem: PersonagemNuvem[];
    slotsLocais: SlotPersonagemLocal[];
    excluindoId: string | null;
    textoConfirmacaoExclusao: string;
    aoDefinirExcluindo: (id: string | null, texto: string) => void;
    aoJogarLocal: (slot: SlotPersonagemLocal) => void;
    aoJogarNuvem: (p: PersonagemNuvem) => void;
    aoExcluirLocal: (id: string) => void;
    aoExcluirNuvem: (id: string) => void;
    aoIrParaCriacao: () => void;
    aoVoltarTitulo?: () => void;
  }
): void {
  const modal = document.createElement('section');
  modal.className = 'game-window';
  modal.style.maxWidth = '680px';
  modal.style.top = '50%';
  modal.style.left = '50%';
  modal.style.transform = 'translate(-50%, -50%)';
  modal.style.zIndex = '60';

  const lista = opcoes.online
    ? opcoes.personagensNuvem.map((p) => ({
        id: p.id,
        nome: p.nome,
        classe: p.data.personagem.classe,
        nivel: p.data.personagem.nivelBase,
        mapaNome: buscarMapaPorId(p.data.estadoCaca.mapaAtualId).nome,
        ultimaVez: p.updated_at
          ? new Date(p.updated_at).toLocaleString('pt-BR', {
              dateStyle: 'short',
              timeStyle: 'short',
            })
          : 'Recente',
        visual: p.data.personagem.visualAprendizId,
        paletaCabelo: p.data.personagem.paletaCabelo,
        paletaRoupa: p.data.personagem.paletaRoupa,
        nativoNuvem: p,
        nativoLocal: null as SlotPersonagemLocal | null,
      }))
    : opcoes.slotsLocais.map((s) => ({
        id: s.id,
        nome: s.save.personagem.nome,
        classe: s.save.personagem.classe,
        nivel: s.save.personagem.nivelBase,
        mapaNome: buscarMapaPorId(s.save.estadoCaca.mapaAtualId).nome,
        ultimaVez: s.save.salvoEmMs
          ? new Date(s.save.salvoEmMs).toLocaleString('pt-BR', {
              dateStyle: 'short',
              timeStyle: 'short',
            })
          : 'Local',
        visual: s.save.personagem.visualAprendizId,
        paletaCabelo: s.save.personagem.paletaCabelo,
        paletaRoupa: s.save.personagem.paletaRoupa,
        nativoNuvem: null as PersonagemNuvem | null,
        nativoLocal: s,
      }));

  modal.innerHTML = `
    <div class="game-window-header">
      <strong>Seus Personagens (${lista.length}/4)</strong>
      ${
        opcoes.aoVoltarTitulo
          ? '<button type="button" class="btn" id="btn-sel-voltar">Voltar</button>'
          : ''
      }
    </div>
    <div class="game-window-body" style="display:flex;flex-direction:column;gap:10px">
      <div id="char-select-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px"></div>
      <div class="slot-buttons" style="justify-content:space-between">
        <span style="font-size:12px;color:#9ca3b8">${
          opcoes.online ? 'Conta online (até 4 personagens)' : 'Modo offline local'
        }</span>
        ${
          lista.length < 4
            ? '<button type="button" class="btn btn-tab active" id="btn-sel-criar">+ Criar Personagem</button>'
            : '<span class="points-pill">Limite de 4 personagens atingido</span>'
        }
      </div>
    </div>
  `;

  const grid = modal.querySelector('#char-select-grid')!;
  for (const item of lista) {
    const card = document.createElement('div');
    card.className = 'tooltip-box';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.gap = '8px';

    const top = document.createElement('div');
    top.style.display = 'flex';
    top.style.alignItems = 'center';
    top.style.gap = '10px';

    const cvs = document.createElement('canvas');
    cvs.width = 56;
    cvs.height = 56;
    cvs.style.imageRendering = 'pixelated';
    cvs.style.background = 'var(--panel-deep)';
    cvs.style.border = '1px solid var(--border)';
    cvs.style.borderRadius = 'var(--radius-sm)';
    desenharPreviewSprite(
      cvs,
      item.classe,
      item.visual,
      item.paletaCabelo,
      item.paletaRoupa,
      0,
      3
    );

    const clNome = CATALOGO_CLASSES[item.classe as ClasseId]?.nome ?? item.classe;
    const meta = document.createElement('div');
    meta.style.flex = '1';
    meta.innerHTML = `
      <strong style="font-family:var(--font-title);color:var(--gold);font-size:15px">${item.nome}</strong>
      <div style="font-size:13px;color:var(--text)">${clNome} · Nv.${item.nivel}</div>
      <div style="font-size:12px;color:var(--text-muted)">${item.mapaNome}</div>
      <div style="font-size:11px;color:var(--text-muted)">Última vez online: ${item.ultimaVez}</div>
    `;
    top.append(cvs, meta);
    card.appendChild(top);

    if (opcoes.excluindoId === item.id) {
      const conf = document.createElement('div');
      conf.style.display = 'flex';
      conf.style.flexDirection = 'column';
      conf.style.gap = '6px';
      conf.innerHTML = `
        <div style="font-size:12px;color:var(--danger)">Digite <strong>${item.nome}</strong> para excluir:</div>
        <input type="text" class="name-input" id="inp-del-${item.id}" value="${opcoes.textoConfirmacaoExclusao}" placeholder="${item.nome}" />
        <div class="slot-buttons">
          <button type="button" class="btn btn-danger" id="btn-del-ok-${item.id}"${
            opcoes.textoConfirmacaoExclusao === item.nome ? '' : ' disabled'
          }>Confirmar exclusão</button>
          <button type="button" class="btn" id="btn-del-cancel-${item.id}">Cancelar</button>
        </div>
      `;
      const inp = conf.querySelector(`#inp-del-${item.id}`) as HTMLInputElement;
      const btnOk = conf.querySelector(`#btn-del-ok-${item.id}`) as HTMLButtonElement;
      inp.addEventListener('input', () => {
        btnOk.disabled = inp.value !== item.nome;
      });
      btnOk.addEventListener('click', () => {
        if (inp.value !== item.nome) return;
        if (item.nativoNuvem) opcoes.aoExcluirNuvem(item.id);
        else opcoes.aoExcluirLocal(item.id);
      });
      conf
        .querySelector(`#btn-del-cancel-${item.id}`)
        ?.addEventListener('click', () => opcoes.aoDefinirExcluindo(null, ''));
      card.appendChild(conf);
    } else {
      const btns = document.createElement('div');
      btns.className = 'slot-buttons';
      const btnJogar = document.createElement('button');
      btnJogar.type = 'button';
      btnJogar.className = 'btn btn-tab active';
      btnJogar.textContent = 'Jogar';
      btnJogar.addEventListener('click', () => {
        if (item.nativoNuvem) opcoes.aoJogarNuvem(item.nativoNuvem);
        else if (item.nativoLocal) opcoes.aoJogarLocal(item.nativoLocal);
      });

      const btnEx = document.createElement('button');
      btnEx.type = 'button';
      btnEx.className = 'btn';
      btnEx.textContent = 'Excluir';
      btnEx.disabled = !opcoes.online && lista.length <= 1;
      btnEx.addEventListener('click', () =>
        opcoes.aoDefinirExcluindo(item.id, '')
      );
      btns.append(btnJogar, btnEx);
      card.appendChild(btns);
    }

    grid.appendChild(card);
  }

  viewport.appendChild(modal);
  modal.querySelector('#btn-sel-voltar')?.addEventListener('click', () => {
    opcoes.aoVoltarTitulo?.();
  });
  modal.querySelector('#btn-sel-criar')?.addEventListener('click', () => {
    opcoes.aoIrParaCriacao();
  });
}

let timerNickDebounce: number | null = null;

export function renderizarTelaCriacao3Passos(
  viewport: HTMLElement,
  estado: EstadoCriacaoPersonagem,
  online: boolean,
  aoAtualizar: () => void,
  aoConcluir: (dados: {
    nome: string;
    visualId: string;
    paletaCabelo: string;
    paletaRoupa: string;
    caminhoClasse: ClasseId;
  }) => void,
  aoVoltar?: () => void
): void {
  const modal = document.createElement('section');
  modal.className = 'game-window';
  modal.style.maxWidth = '580px';
  modal.style.top = '50%';
  modal.style.left = '50%';
  modal.style.transform = 'translate(-50%, -50%)';
  modal.style.zIndex = '60';

  const nomesDir = ['Frente', 'Costas', 'Esquerda', 'Direita'];
  modal.innerHTML = `
    <div class="game-window-header">
      <strong>Criar Personagem — Passo ${estado.passo}/3</strong>
      ${
        aoVoltar
          ? '<button type="button" class="btn" id="btn-cr-voltar">Voltar</button>'
          : ''
      }
    </div>
    <div class="game-window-body" style="display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <span class="btn btn-tab${estado.passo === 1 ? ' active' : ''}">1. Aparência</span>
        <span class="btn btn-tab${estado.passo === 2 ? ' active' : ''}">2. Nick</span>
        <span class="btn btn-tab${estado.passo === 3 ? ' active' : ''}">3. Caminho</span>
      </div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;background:rgba(13,11,18,0.65);border:1px solid #414968;border-radius:10px;padding:10px">
          <canvas id="cr-preview-canvas" width="96" height="96" style="image-rendering:pixelated"></canvas>
          <div class="slot-buttons">
            <button type="button" class="btn" id="btn-cr-girar" style="font-size:11px;padding:3px 8px">↻ Girar (${nomesDir[estado.direcaoPreview]})</button>
          </div>
        </div>
        <div id="cr-step-content" style="flex:1;min-width:240px;display:flex;flex-direction:column;gap:8px"></div>
      </div>
      <div class="slot-buttons" style="justify-content:space-between">
        <button type="button" class="btn" id="btn-cr-ant"${estado.passo === 1 ? ' disabled' : ''}>← Anterior</button>
        ${
          estado.passo < 3
            ? '<button type="button" class="btn btn-tab active" id="btn-cr-prox">Próximo →</button>'
            : '<button type="button" class="btn btn-tab active" id="btn-cr-final">Começar jornada</button>'
        }
      </div>
    </div>
  `;

  const previewCvs = modal.querySelector('#cr-preview-canvas') as HTMLCanvasElement;
  desenharPreviewSprite(
    previewCvs,
    'aprendiz',
    estado.visualId,
    estado.paletaCabelo,
    estado.paletaRoupa,
    estado.direcaoPreview,
    4
  );

  const stepBody = modal.querySelector('#cr-step-content')!;

  if (estado.passo === 1) {
    stepBody.innerHTML = `
      <div style="font-size:12px;color:#ffd75e">Visual base (6 opções):</div>
      <div id="cr-visuais" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px"></div>
      <div style="font-size:12px;color:#ffd75e;margin-top:4px">Cor do cabelo:</div>
      <div id="cr-cabelo" style="display:flex;gap:6px;flex-wrap:wrap"></div>
      <div style="font-size:12px;color:#ffd75e;margin-top:4px">Cor da roupa:</div>
      <div id="cr-roupa" style="display:flex;gap:6px;flex-wrap:wrap"></div>
    `;
    const visBox = stepBody.querySelector('#cr-visuais')!;
    for (const v of VISUAIS_APRENDIZ) {
      const arteV = obterArteClasse('aprendiz', v.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = estado.visualId === v.id ? 'btn btn-tab active' : 'btn';
      b.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px';
      b.innerHTML = `<img src="${arteV.faceset}" width="28" height="28" style="image-rendering:pixelated" alt="" /><span style="font-size:10px">${v.nome}</span>`;
      b.addEventListener('click', () => {
        estado.visualId = v.id;
        aoAtualizar();
      });
      visBox.appendChild(b);
    }
    const cabBox = stepBody.querySelector('#cr-cabelo')!;
    for (const p of PALETAS_CABELO) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = estado.paletaCabelo === p.id ? 'btn btn-tab active' : 'btn';
      b.style.cssText = 'padding:4px 8px;font-size:11px;display:inline-flex;align-items:center;gap:4px';
      b.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:${p.cor};display:inline-block"></span>${p.nome}`;
      b.addEventListener('click', () => {
        estado.paletaCabelo = p.id;
        aoAtualizar();
      });
      cabBox.appendChild(b);
    }
    const rouBox = stepBody.querySelector('#cr-roupa')!;
    for (const p of PALETAS_ROUPA) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = estado.paletaRoupa === p.id ? 'btn btn-tab active' : 'btn';
      b.style.cssText = 'padding:4px 8px;font-size:11px;display:inline-flex;align-items:center;gap:4px';
      b.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:${p.cor};display:inline-block"></span>${p.nome}`;
      b.addEventListener('click', () => {
        estado.paletaRoupa = p.id;
        aoAtualizar();
      });
      rouBox.appendChild(b);
    }
  } else if (estado.passo === 2) {
    const corStatus =
      estado.nickStatus === 'disponivel'
        ? '#8fdc5a'
        : estado.nickStatus === 'em_uso' || estado.nickStatus === 'invalido'
          ? '#ff8f8f'
          : '#9ca3b8';
    stepBody.innerHTML = `
      <label style="font-size:12px">Escolha seu nick único (3 a 16 caracteres):
        <input id="inp-cr-nick" type="text" class="name-input" maxlength="16" value="${estado.nome}" placeholder="Ex: Cavaleiro_01" style="width:100%;margin-top:4px" />
      </label>
      <div id="cr-nick-status" style="font-size:12px;color:${corStatus}">${
        estado.nickMensagem ||
        (online
          ? 'Digite um nick para verificar disponibilidade.'
          : 'Modo offline: checagem online será feita ao vincular conta.')
      }</div>
      <div id="cr-nick-sugestoes" style="display:flex;gap:6px;flex-wrap:wrap"></div>
    `;
    const inp = stepBody.querySelector('#inp-cr-nick') as HTMLInputElement;
    const statusEl = stepBody.querySelector('#cr-nick-status') as HTMLElement;
    const sugEl = stepBody.querySelector('#cr-nick-sugestoes') as HTMLElement;

    const renderSug = (lista: string[]) => {
      sugEl.innerHTML = '';
      for (const s of lista) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn';
        b.style.cssText = 'font-size:11px;padding:3px 7px';
        b.textContent = s;
        b.addEventListener('click', () => {
          estado.nome = s;
          estado.nickStatus = 'disponivel';
          estado.nickMensagem = 'Sugestão selecionada (disponível)!';
          estado.sugestoes = [];
          aoAtualizar();
        });
        sugEl.appendChild(b);
      }
    };
    if (estado.sugestoes.length > 0) renderSug(estado.sugestoes);

    inp.addEventListener('input', () => {
      estado.nome = inp.value;
      if (timerNickDebounce !== null) {
        window.clearTimeout(timerNickDebounce);
      }
      const val = validarNick(inp.value);
      if (!val.valido) {
        estado.nickStatus = 'invalido';
        estado.nickMensagem = val.motivo ?? 'Nick inválido.';
        estado.sugestoes = [];
        statusEl.style.color = '#ff8f8f';
        statusEl.textContent = estado.nickMensagem;
        sugEl.innerHTML = '';
        return;
      }
      if (!online) {
        estado.nickStatus = 'disponivel';
        estado.nickMensagem = 'Formato válido (offline).';
        estado.sugestoes = [];
        statusEl.style.color = '#8fdc5a';
        statusEl.textContent = estado.nickMensagem;
        return;
      }
      estado.nickStatus = 'checando';
      estado.nickMensagem = 'Verificando disponibilidade...';
      statusEl.style.color = '#9ca3b8';
      statusEl.textContent = estado.nickMensagem;
      timerNickDebounce = window.setTimeout(async () => {
        const ok = await verificarNickDisponivelNuvem(val.nickLimpo);
        if (ok === false) {
          estado.nickStatus = 'em_uso';
          estado.nickMensagem = 'Este nick já está em uso!';
          estado.sugestoes = await sugerirNicksLivresNuvem(
            gerarSugestoesNick(val.nickLimpo)
          );
          statusEl.style.color = '#ff8f8f';
          statusEl.textContent = estado.nickMensagem;
          renderSug(estado.sugestoes);
        } else {
          estado.nickStatus = 'disponivel';
          estado.nickMensagem = 'Nick disponível!';
          estado.sugestoes = [];
          statusEl.style.color = '#8fdc5a';
          statusEl.textContent = estado.nickMensagem;
          sugEl.innerHTML = '';
        }
      }, 400);
    });
  } else {
    stepBody.innerHTML = `
      <div style="font-size:12px;color:#cbd5f0">
        Todos começam como <strong>Aprendiz</strong>. Escolha a classe que pretende seguir no nível 10 (guia para tutorial e distribuição sugerida):
      </div>
      <div id="cr-caminhos" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px"></div>
    `;
    const camBox = stepBody.querySelector('#cr-caminhos')!;
    for (const cid of PRIMEIRAS_CLASSES) {
      const def = CATALOGO_CLASSES[cid];
      const arte = obterArteClasse(cid);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = estado.caminhoClasse === cid ? 'btn btn-tab active' : 'btn';
      b.style.cssText = 'display:flex;align-items:flex-start;gap:8px;text-align:left;padding:6px';
      b.innerHTML = `
        <img src="${arte.faceset}" width="28" height="28" style="image-rendering:pixelated;border-radius:4px;flex-shrink:0" alt="" />
        <div style="min-width:0">
          <strong style="font-size:12px;color:#ffd75e">${def.nome}</strong>
          <div style="font-size:10px;color:#5fd3f5">${def.papel}</div>
          <div style="font-size:10px;color:#cbd5f0;line-height:1.2">${def.descricao}</div>
        </div>
      `;
      b.addEventListener('click', () => {
        estado.caminhoClasse = cid;
        aoAtualizar();
      });
      camBox.appendChild(b);
    }
  }

  viewport.appendChild(modal);

  modal.querySelector('#btn-cr-voltar')?.addEventListener('click', () => {
    aoVoltar?.();
  });
  modal.querySelector('#btn-cr-girar')?.addEventListener('click', () => {
    const ordem: Direcao4[] = [0, 2, 1, 3];
    const idx = ordem.indexOf(estado.direcaoPreview);
    estado.direcaoPreview = ordem[(idx + 1) % ordem.length];
    aoAtualizar();
  });
  modal.querySelector('#btn-cr-ant')?.addEventListener('click', () => {
    if (estado.passo > 1) {
      estado.passo = (estado.passo - 1) as 1 | 2 | 3;
      aoAtualizar();
    }
  });
  modal.querySelector('#btn-cr-prox')?.addEventListener('click', () => {
    if (estado.passo === 2) {
      const val = validarNick(estado.nome);
      if (!val.valido) {
        estado.nickStatus = 'invalido';
        estado.nickMensagem = val.motivo ?? 'Nick inválido.';
        aoAtualizar();
        return;
      }
      if (online && estado.nickStatus === 'em_uso') return;
      estado.nome = val.nickLimpo;
    }
    if (estado.passo < 3) {
      estado.passo = (estado.passo + 1) as 1 | 2 | 3;
      aoAtualizar();
    }
  });
  modal.querySelector('#btn-cr-final')?.addEventListener('click', () => {
    const val = validarNick(estado.nome);
    if (!val.valido) {
      estado.passo = 2;
      estado.nickStatus = 'invalido';
      estado.nickMensagem = val.motivo ?? 'Nick inválido.';
      aoAtualizar();
      return;
    }
    aoConcluir({
      nome: val.nickLimpo,
      visualId: estado.visualId,
      paletaCabelo: estado.paletaCabelo,
      paletaRoupa: estado.paletaRoupa,
      caminhoClasse: estado.caminhoClasse,
    });
  });
}
