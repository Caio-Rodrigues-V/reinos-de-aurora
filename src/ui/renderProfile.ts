import { filtrarPalavroes } from '../game/chatFilter';
import { montarFiltroPaleta } from '../game/data/arte';
import { CATALOGO_CLASSES } from '../game/data/classes';
import { obterVisualEquipamentoPersonagem } from '../game/data/items';
import { iconeItem } from '../game/data/itemIcones';
import { MAPAS, buscarMapaPorId } from '../game/data/maps';
import { CATALOGO_CARTAS } from '../game/data/cards';
import type { SaveJogo } from '../game/save';
import { vincularTooltipItem } from './art/icons';
import { desenharAtorNinja } from './art/ninjaArt';

const TITULOS_DISPONIVEIS = [
  'Viajante de Aurora',
  'Caçador de Elites',
  'Guardião Estelar',
  'Mestre das Cartas',
  'Lenda de Aurora',
];

export function renderizarPerfilJogador(
  container: HTMLElement,
  saveAlvo: SaveJogo,
  opcoes: {
    ehProprio: boolean;
    esconderCartas: boolean;
    posicaoRanking?: number | null;
    aoSalvarProprio?: () => void;
  }
): void {
  container.innerHTML = '';
  const p = saveAlvo.personagem;
  const clNome = CATALOGO_CLASSES[p.classe]?.nome ?? p.classe;
  const mapaNome = buscarMapaPorId(saveAlvo.estadoCaca.mapaAtualId).nome;

  const panel = document.createElement('section');
  panel.className = 'panel';

  const top = document.createElement('div');
  top.className = 'sheet-hero-card';
  const cvs = document.createElement('canvas');
  cvs.width = 76;
  cvs.height = 76;
  cvs.className = 'sheet-hero-canvas';
  const ctx = cvs.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    desenharAtorNinja(ctx, {
      tipo: 'classe',
      id: p.classe,
      visualAprendizId: p.visualAprendizId,
      paletaFiltro: montarFiltroPaleta(p.paletaCabelo, p.paletaRoupa),
      x: 38,
      y: 52,
      direcao: 0,
      anim: 'parado',
      tempoSeg: performance.now() / 1000,
      escala: 4,
      visualEquipado: obterVisualEquipamentoPersonagem(p.equipamentos),
    });
  }

  const conquistas = Object.values(saveAlvo.diarioAbates ?? {}).filter(
    (q) => q >= 100
  ).length;
  const totalCartas = Object.keys(p.albumCartas ?? {}).length;

  const meta = document.createElement('div');
  meta.className = 'sheet-hero-info';
  meta.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <strong style="font-size:16px;color:#ffd75e">${p.nome}</strong>
      <span class="points-pill">${p.titulo ?? 'Viajante de Aurora'}</span>
      ${
        opcoes.posicaoRanking
          ? `<span class="points-pill">Ranking #${opcoes.posicaoRanking}</span>`
          : ''
      }
    </div>
    <div style="font-size:12px;color:#cbd5f0;margin-top:4px">
      ${clNome} · Base Nv.${p.nivelBase} · Classe Nv.${p.nivelClasse} · Renascimentos: ${p.renascimentos ?? 0}/5
    </div>
    <div style="font-size:11px;color:#9ca3b8;margin-top:2px">
      Mapa atual: ${mapaNome} · Conquistas: ${conquistas} · Cartas: ${totalCartas}/${CATALOGO_CARTAS.length}
      ${p.criadoEmIso ? ` · Criado em ${p.criadoEmIso.slice(0, 10)}` : ''}
    </div>
    <div style="font-size:12px;color:#fbf6ea;margin-top:6px;font-style:italic">
      "${p.frasePerfil || 'Sem frase de perfil ainda.'}"
    </div>
  `;
  top.append(cvs, meta);
  panel.appendChild(top);

  if (opcoes.ehProprio) {
    const editBox = document.createElement('div');
    editBox.className = 'tooltip-box';
    editBox.style.marginBottom = '10px';
    editBox.innerHTML = `
      <div class="tooltip-title">Personalizar seu perfil</div>
      <div class="actions-row" style="margin-bottom:6px">
        <input id="inp-perfil-frase" type="text" maxlength="80" class="name-input" style="flex:1" placeholder="Frase de perfil (até 80 caracteres)..." value="${p.frasePerfil ?? ''}" />
        <select id="sel-perfil-titulo" class="name-input">
          ${TITULOS_DISPONIVEIS.map(
            (t) => `<option value="${t}"${(p.titulo ?? '') === t ? ' selected' : ''}>${t}</option>`
          ).join('')}
        </select>
        <button type="button" class="btn btn-tab active" id="btn-perfil-salvar">Salvar</button>
      </div>
    `;
    editBox.querySelector('#btn-perfil-salvar')?.addEventListener('click', () => {
      const inp = editBox.querySelector('#inp-perfil-frase') as HTMLInputElement;
      const sel = editBox.querySelector('#sel-perfil-titulo') as HTMLSelectElement;
      p.frasePerfil = filtrarPalavroes(inp.value.trim()).slice(0, 80);
      p.titulo = sel.value;
      opcoes.aoSalvarProprio?.();
    });
    panel.appendChild(editBox);
  }

  // Equipamentos inspecionáveis
  const eqBox = document.createElement('div');
  eqBox.className = 'tooltip-box';
  eqBox.style.marginBottom = '10px';
  eqBox.innerHTML = `<div class="tooltip-title">Equipamentos (${
    opcoes.esconderCartas ? 'cartas ocultas por privacidade' : 'inspeção completa'
  })</div>`;
  const eqRow = document.createElement('div');
  eqRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  const eqs = Object.values(p.equipamentos ?? {}).filter(
    (e): e is NonNullable<typeof e> => Boolean(e)
  );
  if (eqs.length === 0) {
    eqRow.innerHTML = '<span style="font-size:12px;color:#9ca3b8">Nenhum equipamento equipado.</span>';
  } else {
    for (const eq of eqs) {
      const chip = document.createElement('div');
      chip.className = `inv-slot rarity-bg-${eq.raridade}`;
      chip.innerHTML = `${
        eq.nivelRefino > 0 ? `<span class="inv-slot-ref">+${eq.nivelRefino}</span>` : ''
      }<img src="${iconeItem(eq.itemId)}" width="30" height="30" style="image-rendering:pixelated" alt="${eq.nome}" />`;
      const eqVisivel = opcoes.esconderCartas ? { ...eq, cartasEncaixadas: [] } : eq;
      vincularTooltipItem(chip, eq.itemId, p, false, undefined, eqVisivel);
      eqRow.appendChild(chip);
    }
  }
  eqBox.appendChild(eqRow);
  panel.appendChild(eqBox);

  // Álbum de cartas por mapa
  const albBox = document.createElement('div');
  albBox.className = 'tooltip-box';
  albBox.innerHTML = `<div class="tooltip-title">Álbum de Cartas por Mapa</div>`;
  const albGrid = document.createElement('div');
  albGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;font-size:11px';
  for (const mp of MAPAS) {
    const ids = [...mp.monstros.map((m) => m.id), mp.chefe.id];
    const cartasMapa = CATALOGO_CARTAS.filter((c) => ids.includes(c.monstroId));
    const obtidas = cartasMapa.filter((c) => (p.albumCartas[c.id] ?? 0) > 0).length;
    const item = document.createElement('div');
    item.style.cssText = 'display:flex;justify-content:space-between;padding:3px 6px;background:rgba(13,11,18,0.45);border-radius:4px';
    item.innerHTML = `<span>${mp.nome}</span><strong style="color:${obtidas === cartasMapa.length ? '#8fdc5a' : '#cbd5f0'}">${obtidas}/${cartasMapa.length}</strong>`;
    albGrid.appendChild(item);
  }
  albBox.appendChild(albGrid);
  panel.appendChild(albBox);

  container.appendChild(panel);
}
