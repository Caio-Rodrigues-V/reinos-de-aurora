import type { Personagem } from './types';

export type SlotCosmetico =
  | 'chapeu'
  | 'roupa'
  | 'capa'
  | 'aura'
  | 'rastro'
  | 'moldura'
  | 'corNick';

export interface DefinicaoCosmetico {
  id: string;
  nome: string;
  slot: SlotCosmetico;
  custoCoroas: number;
  fonte: 'loja' | 'vip' | 'evento' | 'conquista' | 'ranking';
  valorVisual: string; // cor hex, filtro ou id visual
  descricao: string;
}

export const CATALOGO_COSMETICOS: DefinicaoCosmetico[] = [
  {
    id: 'cos-chapeu-explorador',
    nome: 'Chapéu do Explorador',
    slot: 'chapeu',
    custoCoroas: 3000,
    fonte: 'loja',
    valorVisual: 'capuz-aurora',
    descricao: 'Visual de chapéu clássico sem alterar atributos.',
  },
  {
    id: 'cos-roupa-carmesim',
    nome: 'Traje Carmesim',
    slot: 'roupa',
    custoCoroas: 8000,
    fonte: 'loja',
    valorVisual: 'hue-rotate(330deg) saturate(1.3)',
    descricao: 'Muda a paleta da roupa para vermelho carmesim.',
  },
  {
    id: 'cos-capa-aurora',
    nome: 'Capa da Aurora',
    slot: 'capa',
    custoCoroas: 6000,
    fonte: 'loja',
    valorVisual: '#5fd3f5',
    descricao: 'Capa azul-celeste visível nas costas.',
  },
  {
    id: 'cos-aura-estelar',
    nome: 'Aura Estelar',
    slot: 'aura',
    custoCoroas: 15000,
    fonte: 'loja',
    valorVisual: '#ffd75e',
    descricao: 'Brilho dourado contínuo aos pés do personagem.',
  },
  {
    id: 'cos-rastro-brasas',
    nome: 'Rastro de Brasas',
    slot: 'rastro',
    custoCoroas: 12000,
    fonte: 'loja',
    valorVisual: '#ff7a2e',
    descricao: 'Deixa pequenas faíscas ao caminhar.',
  },
  {
    id: 'cos-moldura-real',
    nome: 'Moldura Real',
    slot: 'moldura',
    custoCoroas: 10000,
    fonte: 'loja',
    valorVisual: '#b8913a',
    descricao: 'Borda dourada no retrato do HUD e perfil.',
  },
  {
    id: 'cos-nick-dourado',
    nome: 'Cor de Nick Dourada',
    slot: 'corNick',
    custoCoroas: 20000,
    fonte: 'loja',
    valorVisual: '#ffd75e',
    descricao: 'Destaca seu nome no mapa e no perfil.',
  },
  {
    id: 'cos-vip-mensal',
    nome: 'Aura Imperial (VIP Mensal)',
    slot: 'aura',
    custoCoroas: 0,
    fonte: 'vip',
    valorVisual: '#b97cff',
    descricao: 'Cosmético exclusivo mensal para assinantes VIP.',
  },
];

export function adquirirOuEquiparCosmetico(
  personagem: Personagem,
  cosmeticoId: string,
  isVip = false
): { sucesso: boolean; mensagem: string } {
  const def = CATALOGO_COSMETICOS.find((c) => c.id === cosmeticoId);
  if (!def) return { sucesso: false, mensagem: 'Cosmético inválido.' };

  const possuidos = personagem.cosmeticosComprados ?? [];
  if (!possuidos.includes(def.id)) {
    if (def.fonte === 'vip' && !isVip) {
      return { sucesso: false, mensagem: 'Exclusivo para assinantes VIP.' };
    }
    if (def.custoCoroas > 0 && personagem.coroas < def.custoCoroas) {
      return {
        sucesso: false,
        mensagem: `Precisa de ${def.custoCoroas.toLocaleString('pt-BR')} Coroas.`,
      };
    }
    if (def.custoCoroas > 0) personagem.coroas -= def.custoCoroas;
    personagem.cosmeticosComprados = [...possuidos, def.id];
  }

  personagem.cosmeticosEquipados = {
    ...(personagem.cosmeticosEquipados ?? {}),
    [def.slot]: def.id,
  };
  return { sucesso: true, mensagem: `${def.nome} equipado (apenas visual)!` };
}
