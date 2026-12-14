import {
  CATALOGO_COSMETICOS,
  adquirirOuEquiparCosmetico,
  type DefinicaoCosmetico,
} from '../game/cosmetics';
import { montarFiltroPaleta } from '../game/data/arte';
import { obterVisualEquipamentoPersonagem } from '../game/data/items';
import type { Personagem } from '../game/types';
import { desenharAtorNinja, type Direcao4 } from './art/ninjaArt';

export interface EstadoCosmeticosUi {
  previewId: string | null;
  direcao: Direcao4;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoCosmeticosUi(): EstadoCosmeticosUi {
  return {
    previewId: CATALOGO_COSMETICOS[0].id,
    direcao: 0,
    mensagem: 'Cosméticos mudam apenas o visual, sem dar poder.',
    erro: false,
  };
}

export function renderizarCosmeticos(
  container: HTMLElement,
  personagem: Personagem,
  isVip: boolean,
  ui: EstadoCosmeticosUi,
  aoAtualizar: () => void
): void {
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="panel-header">
      <h2>Cosméticos &amp; Provador</h2>
      <span class="points-pill">${personagem.coroas.toLocaleString('pt-BR')} Coroas</span>
    </div>
  `;

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Provador com personagem girando
  const provador = document.createElement('div');
  provador.className = 'panel';
  provador.style.textAlign = 'center';
  const canvas = document.createElement('canvas');
  canvas.width = 140;
  canvas.height = 140;
  canvas.style.imageRendering = 'pixelated';

  const previewDef: DefinicaoCosmetico | undefined = CATALOGO_COSMETICOS.find(
    (c) => c.id === ui.previewId
  );
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    const vis = obterVisualEquipamentoPersonagem(personagem.equipamentos);
    const filtroBase = montarFiltroPaleta(
      personagem.paletaCabelo,
      personagem.paletaRoupa
    );
    const filtroPreview =
      previewDef?.slot === 'roupa' ? previewDef.valorVisual : filtroBase;
    if (previewDef?.slot === 'aura') {
      ctx.save();
      ctx.fillStyle = `${previewDef.valorVisual}55`;
      ctx.beginPath();
      ctx.ellipse(70, 108, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    desenharAtorNinja(ctx, {
      tipo: 'classe',
      id: personagem.classe,
      visualAprendizId: personagem.visualAprendizId,
      paletaFiltro: filtroPreview,
      x: 70,
      y: 86,
      direcao: ui.direcao,
      anim: 'parado',
      tempoSeg: performance.now() / 1000,
      escala: 5,
      visualEquipado: vis,
    });
  }

  const btnGirar = document.createElement('button');
  btnGirar.type = 'button';
  btnGirar.className = 'btn';
  btnGirar.textContent = '↻ Girar';
  btnGirar.addEventListener('click', () => {
    ui.direcao = (((ui.direcao + 1) % 4) as Direcao4);
    aoAtualizar();
  });

  provador.append(
    canvas,
    document.createElement('br'),
    btnGirar,
    (() => {
      const d = document.createElement('div');
      d.className = 'bot-hint';
      d.style.marginTop = '6px';
      d.textContent = previewDef
        ? `Provando: ${previewDef.nome}`
        : 'Selecione um item ao lado para provar.';
      return d;
    })()
  );

  // Lista de cosméticos
  const lista = document.createElement('div');
  lista.className = 'slots-list';
  for (const c of CATALOGO_COSMETICOS) {
    const possui = (personagem.cosmeticosComprados ?? []).includes(c.id);
    const equipado = personagem.cosmeticosEquipados?.[c.slot] === c.id;
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.innerHTML = `
      <div class="slot-meta">
        <strong>${c.nome} <small>(${c.slot})</small></strong>
        <span>${c.descricao}</span>
      </div>
    `;
    const btns = document.createElement('div');
    btns.style.display = 'flex';
    btns.style.gap = '6px';
    const bProvar = document.createElement('button');
    bProvar.type = 'button';
    bProvar.className = 'btn';
    bProvar.textContent = 'Provar';
    bProvar.addEventListener('click', () => {
      ui.previewId = c.id;
      aoAtualizar();
    });
    const bUsar = document.createElement('button');
    bUsar.type = 'button';
    bUsar.className = equipado ? 'btn btn-tab active' : 'btn';
    bUsar.textContent = equipado
      ? 'Equipado'
      : possui
        ? 'Equipar'
        : c.custoCoroas > 0
          ? `${c.custoCoroas.toLocaleString('pt-BR')} Coroas`
          : 'Resgatar VIP';
    bUsar.addEventListener('click', () => {
      const r = adquirirOuEquiparCosmetico(personagem, c.id, isVip);
      ui.mensagem = r.mensagem;
      ui.erro = !r.sucesso;
      aoAtualizar();
    });
    btns.append(bProvar, bUsar);
    row.appendChild(btns);
    lista.appendChild(row);
  }

  grid.append(provador, lista);
  panel.appendChild(grid);

  const fb = document.createElement('div');
  fb.className = ui.erro ? 'feedback error' : 'feedback';
  fb.textContent = ui.mensagem;
  panel.appendChild(fb);
  container.appendChild(panel);
}
