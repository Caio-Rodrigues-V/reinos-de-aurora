import type { RaridadeItem } from './data/items';

export const LIMITE_EXPANSAO_PESO = 100;
export const PASSO_EXPANSAO_PESO = 20;
export const LIMITE_DIARIO_MINERIO_BRILHANTE = 3;

export function calcularTaxaAnuncioMercado(precoCoroas: number): number {
  return Math.max(1, Math.floor(precoCoroas * 0.01));
}

export function calcularTaxaVendaMercado(
  precoCoroas: number,
  vendedorVip: boolean
): number {
  return Math.floor(precoCoroas * (vendedorVip ? 0.03 : 0.05));
}

export function custoTeleporteMapa(nivelMinimoMapa: number): number {
  if (nivelMinimoMapa <= 1) return 0;
  return nivelMinimoMapa * 20;
}

export function custoReparoItem(
  raridade: RaridadeItem,
  nivelRefino: number,
  durabilidadeAtual: number
): number {
  const falta = Math.max(0, 100 - Math.min(100, durabilidadeAtual));
  if (falta <= 0) return 0;
  const multRaridade =
    raridade === 'lendario'
      ? 4
      : raridade === 'epico'
        ? 3
        : raridade === 'raro'
          ? 2
          : raridade === 'incomum'
            ? 1.5
            : 1;
  return Math.max(10, Math.round((falta / 10) * (15 * multRaridade + nivelRefino * 10)));
}

export function custoProximaExpansaoPeso(expansaoAtual = 0): number | null {
  if (expansaoAtual >= LIMITE_EXPANSAO_PESO) return null;
  const etapa = Math.floor(expansaoAtual / PASSO_EXPANSAO_PESO);
  const custos = [1000, 2500, 5000, 10000, 20000];
  return custos[Math.min(custos.length - 1, etapa)];
}

export interface CosmeticoLojaDef {
  id: string;
  nome: string;
  tipo: 'titulo' | 'aura';
  custoCoroas: number;
  descricao: string;
}

export const COSMETICOS_COROAS: CosmeticoLojaDef[] = [
  {
    id: 'titulo-nobre-aurora',
    nome: 'Nobre de Aurora',
    tipo: 'titulo',
    custoCoroas: 5000,
    descricao: 'Título visual exclusivo exibido no perfil e no mapa.',
  },
  {
    id: 'titulo-magnata',
    nome: 'Magnata das Coroas',
    tipo: 'titulo',
    custoCoroas: 25000,
    descricao: 'Título visual dourado para grandes comerciantes.',
  },
  {
    id: 'aura-brasas',
    nome: 'Aura de Brasas',
    tipo: 'aura',
    custoCoroas: 15000,
    descricao: 'Aura cosmética alaranjada ao redor do personagem.',
  },
  {
    id: 'aura-celeste',
    nome: 'Aura Celeste',
    tipo: 'aura',
    custoCoroas: 40000,
    descricao: 'Aura cosmética azulada de estrelas ao redor do personagem.',
  },
];
