import { buscarDefinicaoItem, type RaridadeItem } from '../../game/data/items';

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

const SVG_CAMINHOS: Record<TipoIconeItem, string> = {
  espada: '<path d="M13 2l3 3-8 8-2 3-2-2 3-2 6-10zM4 13l3 3" stroke="currentColor" stroke-width="2" fill="none"/>',
  adaga: '<path d="M12 4l2 2-5 5-3 1 1-3 5-5zM5 12l2 2" stroke="currentColor" stroke-width="2" fill="none"/>',
  cajado: '<path d="M5 15L13 5" stroke="currentColor" stroke-width="2"/><circle cx="13" cy="4" r="2.5" fill="currentColor"/>',
  arco: '<path d="M5 3c5 2 5 10 0 12M5 3l8 6-8 6" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  maca: '<path d="M5 14l6-6" stroke="currentColor" stroke-width="2"/><rect x="10" y="3" width="5" height="5" fill="currentColor"/>',
  escudo: '<path d="M4 3h10v6c0 4-5 6-5 6s-5-2-5-6V3z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  elmo: '<path d="M4 12V8a5 5 0 0 1 10 0v4H4z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  armadura: '<path d="M5 3l2 2h4l2-2 2 3-2 2v7H5V8L3 6l2-3z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  capa: '<path d="M6 3h6l2 12H4L6 3z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  botas: '<path d="M6 3v8h6v3H5V3h1z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  anel: '<circle cx="9" cy="10" r="4" stroke="currentColor" stroke-width="2" fill="none"/><rect x="8" y="4" width="2" height="2" fill="currentColor"/>',
  'pocao-hp': '<path d="M7 3h4v2l3 4v6H4V9l3-4V3z" stroke="currentColor" stroke-width="1.8" fill="none"/><rect x="6" y="10" width="6" height="3" fill="currentColor"/>',
  'pocao-sp': '<path d="M7 3h4v2l3 4v6H4V9l3-4V3z" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="9" cy="11" r="2.2" fill="currentColor"/>',
  minerio: '<polygon points="5,14 3,8 8,3 14,6 13,14" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  carta: '<rect x="4" y="2" width="10" height="14" rx="1" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="9" cy="9" r="2" fill="currentColor"/>',
  material: '<circle cx="9" cy="9" r="4.5" stroke="currentColor" stroke-width="1.8" fill="none"/>',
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
  raridade: RaridadeItem = 'comum'
): string {
  const tipo = resolverTipoIconeItem(itemId);
  const cor = COR_RARIDADE_ICONE[raridade];
  const svg = SVG_CAMINHOS[tipo];
  return `<span class="item-icon" style="color:${cor}" aria-hidden="true"><svg viewBox="0 0 18 18">${svg}</svg></span>`;
}
