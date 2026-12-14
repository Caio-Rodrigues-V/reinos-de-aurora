import { iconeItem } from '../../game/data/itemIcones';
import { INFO_QUALIDADE } from '../../game/crafting';
import {
  buscarRunaPorId,
  detectarPalavrasRunicasNoItem,
} from '../../game/data/runas';
import { classeCssRefino } from './refineGlow';
import {
  ROTULOS_RARIDADE,
  buscarDefinicaoItem,
  type RaridadeItem,
  type SlotEquipamento,
} from '../../game/data/items';
import { buscarCartaPorId } from '../../game/data/cards';
import {
  buscarConjuntoPorItemId,
  contarPecasConjuntoEquipadas,
} from '../../game/data/sets';
import {
  chanceRealDropJogador,
  indiceFontes,
  melhoresFontesItem,
} from '../../game/drops';
import type { Personagem, QualidadeCraft } from '../../game/types';

export type TipoIconeItem =
  | 'espada'
  | 'adaga'
  | 'cajado'
  | 'arco'
  | 'maca'
  | 'escudo'
  | 'elmo'
  | 'armadura'
  | 'capa'
  | 'botas'
  | 'anel'
  | 'pocao-hp'
  | 'pocao-sp'
  | 'minerio'
  | 'carta'
  | 'material';

export const COR_RARIDADE_ICONE: Record<RaridadeItem, string> = {
  comum: '#d3d8e2',
  incomum: '#8fdc5a',
  raro: '#6fd8f7',
  epico: '#b57cf0',
  lendario: '#ffd75e',
};

export function resolverTipoIconeItem(itemId: string): TipoIconeItem {
  if (itemId.startsWith('carta-')) return 'carta';
  const def = buscarDefinicaoItem(itemId);
  if (!def) return 'material';

  if (def.id.includes('minerio')) return 'minerio';
  if (def.categoria === 'consumivel') {
    return def.curaSp ? 'pocao-sp' : 'pocao-hp';
  }
  if (def.categoria === 'equipamento') {
    if (def.slotEquipamento === 'arma') {
      if (def.tipoArma === 'adaga') return 'adaga';
      if (def.tipoArma === 'cajado') return 'cajado';
      if (def.tipoArma === 'arco') return 'arco';
      if (def.tipoArma === 'maca') return 'maca';
      return 'espada';
    }
    if (def.slotEquipamento === 'escudo') return 'escudo';
    if (def.slotEquipamento === 'cabeca') return 'elmo';
    if (def.slotEquipamento === 'armadura') return 'armadura';
    if (def.slotEquipamento === 'capa') return 'capa';
    if (def.slotEquipamento === 'botas') return 'botas';
    if (def.slotEquipamento === 'acessorio') return 'anel';
  }
  return 'material';
}

export function criarHtmlIconeItem(
  itemId: string,
  raridade: RaridadeItem = 'comum',
  tamanho = 24
): string {
  const cor = COR_RARIDADE_ICONE[raridade];
  const src = iconeItem(itemId);
  return `<span class="item-icon" style="display:inline-flex;align-items:center;justify-content:center;width:${tamanho}px;height:${tamanho}px;border:1px solid ${cor};border-radius:4px;background:rgba(13,11,18,0.85);flex-shrink:0" aria-hidden="true"><img src="${src}" alt="" width="${tamanho - 4}" height="${tamanho - 4}" style="image-rendering:pixelated;object-fit:contain" /></span>`;
}

let itemTooltipEl: HTMLDivElement | null = null;
let itemTooltipTimer = 0;

function garantirItemTooltipEl(): HTMLDivElement {
  if (!itemTooltipEl) {
    itemTooltipEl = document.createElement('div');
    itemTooltipEl.style.position = 'fixed';
    itemTooltipEl.style.zIndex = '9999';
    itemTooltipEl.style.display = 'none';
    itemTooltipEl.style.background = 'rgba(13, 11, 18, 0.96)';
    itemTooltipEl.style.border = '1px solid #6b6f8a';
    itemTooltipEl.style.borderRadius = '6px';
    itemTooltipEl.style.padding = '8px 10px';
    itemTooltipEl.style.maxWidth = '280px';
    itemTooltipEl.style.fontSize = '12px';
    itemTooltipEl.style.boxShadow = '0 6px 20px rgba(0,0,0,0.65)';
    itemTooltipEl.addEventListener('mouseenter', () => {
      window.clearTimeout(itemTooltipTimer);
    });
    itemTooltipEl.addEventListener('mouseleave', () => {
      if (itemTooltipEl) itemTooltipEl.style.display = 'none';
    });
    document.body.appendChild(itemTooltipEl);
  }
  return itemTooltipEl;
}

export function vincularTooltipItem(
  el: HTMLElement,
  itemId: string,
  personagem: Personagem,
  isVip: boolean,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void,
  itemInstancia?: {
    nivelRefino?: number;
    cartasEncaixadas?: string[];
    slotsRuna?: number;
    runas?: string[];
    qualidade?: QualidadeCraft;
    forjadoPor?: string;
  }
): void {
  el.addEventListener('mouseenter', (ev) => {
    window.clearTimeout(itemTooltipTimer);
    const def = buscarDefinicaoItem(itemId);
    if (!def) return;
    const box = garantirItemTooltipEl();
    const fontes = melhoresFontesItem(itemId, 3);
    const todasFontes = indiceFontes()[itemId];
    const cor = COR_RARIDADE_ICONE[def.raridade];

    const statsList: string[] = [];
    if (def.ataqueBonus) statsList.push(`ATQ +${def.ataqueBonus}`);
    if (def.defesaBonus) statsList.push(`DEF +${def.defesaBonus}`);
    if (def.bonusAtributos) {
      for (const [k, v] of Object.entries(def.bonusAtributos)) {
        if (v) statsList.push(`${k.slice(0, 3).toUpperCase()} +${v}`);
      }
    }
    const statsHtml =
      statsList.length > 0
        ? `<div style="font-size:12px;color:#cbd5f0;margin-bottom:4px">${statsList.join(' · ')}</div>`
        : '';

    let compHtml = '';
    if (def.categoria === 'equipamento' && def.slotEquipamento) {
      const slotComp: SlotEquipamento =
        def.slotEquipamento === 'acessorio' ? 'acessorio1' : def.slotEquipamento;
      const atualEq = personagem.equipamentos[slotComp];
      const dAtq =
        (def.ataqueBonus ?? 0) -
        (atualEq ? (buscarDefinicaoItem(atualEq.itemId)?.ataqueBonus ?? 0) : 0);
      const dDef =
        (def.defesaBonus ?? 0) -
        (atualEq ? (buscarDefinicaoItem(atualEq.itemId)?.defesaBonus ?? 0) : 0);
      const partes: string[] = [];
      if (dAtq !== 0) {
        partes.push(
          `<span style="color:${dAtq > 0 ? '#8fdc5a' : '#ff6b6b'}">ATQ ${
            dAtq > 0 ? `+${dAtq} ▲` : `${dAtq} ▼`
          }</span>`
        );
      }
      if (dDef !== 0) {
        partes.push(
          `<span style="color:${dDef > 0 ? '#8fdc5a' : '#ff6b6b'}">DEF ${
            dDef > 0 ? `+${dDef} ▲` : `${dDef} ▼`
          }</span>`
        );
      }
      if (partes.length > 0) {
        compHtml = `<div style="font-size:11px;margin-bottom:4px">Comparação: ${partes.join(' · ')}</div>`;
      }
    }

    const cartas = itemInstancia?.cartasEncaixadas ?? [];
    const cartasHtml =
      cartas.length > 0
        ? `<div style="font-size:11px;color:#5fd3f5;margin-bottom:4px">Cartas: ${cartas
            .map((cid) => buscarCartaPorId(cid)?.nome ?? cid)
            .join(', ')}</div>`
        : '';

    const runas = itemInstancia?.runas ?? [];
    const slotsRuna = itemInstancia?.slotsRuna ?? 0;
    const palavrasRunicas = detectarPalavrasRunicasNoItem(runas);
    const runasHtml =
      slotsRuna > 0 || runas.length > 0
        ? `<div style="font-size:11px;color:#c792ea;margin-bottom:4px">
            Runas (${runas.length}/${slotsRuna}): ${
              runas.length > 0
                ? runas
                    .map((rid) => {
                      const rDef = buscarRunaPorId(rid);
                      return `<span style="display:inline-flex;align-items:center;gap:2px;margin-right:4px"><img src="${iconeItem(rid)}" width="12" height="12" style="image-rendering:pixelated" alt="" />${rDef?.nome ?? rid}</span>`;
                    })
                    .join('')
                : 'Vazio'
            }
            ${palavrasRunicas
              .map(
                (pw) =>
                  `<div style="color:#ffd75e;font-weight:bold">✦ Palavra Rúnica: ${pw.nome} (${pw.descricao})</div>`
              )
              .join('')}
          </div>`
        : '';

    const refTxt =
      itemInstancia?.nivelRefino && itemInstancia.nivelRefino > 0
        ? `+${itemInstancia.nivelRefino} `
        : '';

    const conjunto = buscarConjuntoPorItemId(itemId);
    const setHtml = conjunto
      ? (() => {
          const eqCount = contarPecasConjuntoEquipadas(personagem, conjunto);
          const cor2 = eqCount >= 2 ? '#8fdc5a' : '#9aa6c8';
          const cor4 = eqCount >= 4 ? '#8fdc5a' : '#9aa6c8';
          return `
            <div style="margin-bottom:6px;padding:4px 6px;background:rgba(255,255,255,0.04);border-radius:4px">
              <div style="font-weight:bold;color:#ffd75e">${conjunto.nome} ${eqCount}/${conjunto.pecas.length}</div>
              <div style="font-size:11px;color:${cor2}">${conjunto.descricao2}</div>
              <div style="font-size:11px;color:${cor4}">${conjunto.descricao4}</div>
            </div>
          `;
        })()
      : '';

    const qualInfo = itemInstancia?.qualidade
      ? INFO_QUALIDADE[itemInstancia.qualidade]
      : null;
    const qualHtml = qualInfo
      ? `<div style="font-size:11px;color:${qualInfo.cor};font-weight:bold">Qualidade: ${qualInfo.nome} (+${Math.round((qualInfo.mult - 1) * 100)}%)</div>`
      : '';
    const forjaHtml = itemInstancia?.forjadoPor
      ? `<div style="font-size:11px;color:#ffd75e;margin-bottom:3px">Forjado por ${itemInstancia.forjadoPor}</div>`
      : '';

    box.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
        ${criarHtmlIconeItem(itemId, def.raridade, 40)}
        <div>
          <div class="${classeCssRefino(itemInstancia?.nivelRefino ?? 0)}" style="font-weight:bold;color:${cor}">${refTxt}${def.nome}</div>
          <div style="font-size:11px;color:#9aa6c8">${ROTULOS_RARIDADE[def.raridade]} · ${def.categoria}</div>
        </div>
      </div>
      ${qualHtml}
      ${forjaHtml}
      ${statsHtml}
      ${compHtml}
      ${cartasHtml}
      ${runasHtml}
      <div style="margin-bottom:6px">${def.descricao}</div>
      ${setHtml}
      <div style="font-weight:bold;color:#ffd75e;font-size:11px;margin-bottom:3px">Onde conseguir:</div>
    `;

    if (fontes.length > 0) {
      for (const f of fontes) {
        const real = chanceRealDropJogador(
          f.chancePercent,
          f.nivel,
          personagem,
          isVip
        );
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.alignItems = 'center';
        row.style.justifyContent = 'space-between';
        row.style.gap = '6px';
        row.style.marginBottom = '3px';
        row.innerHTML = `<span style="font-size:11px">${f.monstroNome} (${f.mapaNome}, Nv.${f.nivel}) · <strong>${real}%</strong></span>`;
        if (aoCacarAqui && !f.ehChefe) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn';
          btn.style.fontSize = '10px';
          btn.style.padding = '2px 5px';
          btn.textContent = 'Caçar aqui';
          btn.addEventListener('click', (clickEv) => {
            clickEv.stopPropagation();
            box.style.display = 'none';
            aoCacarAqui(f.mapaId, f.monstroId);
          });
          row.appendChild(btn);
        }
        box.appendChild(row);
      }
    }
    const extras = [
      ...(todasFontes?.receitas ?? []),
      ...(todasFontes?.lojas ?? []),
      ...(todasFontes?.missoes ?? []),
    ];
    if (extras.length > 0) {
      const extEl = document.createElement('div');
      extEl.style.fontSize = '11px';
      extEl.style.color = '#8fdc5a';
      extEl.textContent = `Outras fontes: ${extras.slice(0, 3).join(', ')}`;
      box.appendChild(extEl);
    } else if (fontes.length === 0) {
      const sem = document.createElement('div');
      sem.style.fontSize = '11px';
      sem.style.color = '#9aa6c8';
      sem.textContent = 'Sem fonte de drop registrada.';
      box.appendChild(sem);
    }

    const wikiHint = document.createElement('div');
    wikiHint.style.cssText =
      'margin-top:6px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.08);font-size:10px;color:#5fd3f5';
    wikiHint.textContent = 'Shift+clique: abrir na Wiki';
    box.appendChild(wikiHint);

    box.style.display = 'block';
    const x = Math.min(window.innerWidth - 290, ev.clientX + 12);
    const y = Math.min(window.innerHeight - 200, Math.max(8, ev.clientY - 10));
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
  });

  el.addEventListener('click', (ev) => {
    if (!ev.shiftKey) return;
    ev.preventDefault();
    ev.stopPropagation();
    window.dispatchEvent(
      new CustomEvent('aurora:abrir-wiki', {
        detail: { tipo: 'item', id: itemId },
      })
    );
  });

  el.addEventListener('mouseleave', () => {
    itemTooltipTimer = window.setTimeout(() => {
      if (itemTooltipEl) itemTooltipEl.style.display = 'none';
    }, 180);
  });
}
