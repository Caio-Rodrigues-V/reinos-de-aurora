import type { AtributoId } from '../types';

export type ElementoRuna =
  | 'neutro'
  | 'fogo'
  | 'agua'
  | 'terra'
  | 'vento'
  | 'sagrado'
  | 'sombra'
  | 'veneno';

export type TierRuna = 'menor' | 'maior' | 'ancestral';
export type SlotRunaPermitido = 'arma' | 'armadura' | 'acessorio';

export interface EfeitoRuna {
  atributo?: AtributoId;
  valorAtributo?: number;
  ataqueBonus?: number;
  defesaBonus?: number;
  critico?: number;
  rouboVidaPercent?: number;
  bonusXpPercent?: number;
  bonusDropPercent?: number;
  danoElementoPercent?: number;
}

export interface RunaDef {
  id: string;
  nome: string;
  tier: TierRuna;
  slotsPermitidos: SlotRunaPermitido[];
  efeito: EfeitoRuna;
  elemento?: ElementoRuna;
  descricao: string;
}

export interface PalavraRunicaDef {
  id: string;
  nome: string;
  runasExigidas: [string, string];
  descricao: string;
  efeito: EfeitoRuna;
}

export const RUNAS: RunaDef[] = [
  // === TIER MENOR (5) — Craftadas na Joalheria com Pó Rúnico ===
  {
    id: 'runa-forca-menor',
    nome: 'Runa da Brasa Menor',
    tier: 'menor',
    slotsPermitidos: ['arma', 'acessorio'],
    efeito: { atributo: 'forca', valorAtributo: 2, ataqueBonus: 5 },
    elemento: 'fogo',
    descricao: '+2 Força e +5 Ataque físico.',
  },
  {
    id: 'runa-agilidade-menor',
    nome: 'Runa do Vento Menor',
    tier: 'menor',
    slotsPermitidos: ['armadura', 'acessorio'],
    efeito: { atributo: 'agilidade', valorAtributo: 2, critico: 2 },
    elemento: 'vento',
    descricao: '+2 Agilidade e +2% Crítico.',
  },
  {
    id: 'runa-vitalidade-menor',
    nome: 'Runa da Rocha Menor',
    tier: 'menor',
    slotsPermitidos: ['armadura'],
    efeito: { atributo: 'vitalidade', valorAtributo: 2, defesaBonus: 8 },
    elemento: 'terra',
    descricao: '+2 Vitalidade e +8 Defesa física.',
  },
  {
    id: 'runa-intelecto-menor',
    nome: 'Runa da Maré Menor',
    tier: 'menor',
    slotsPermitidos: ['arma', 'acessorio'],
    efeito: { atributo: 'inteligencia', valorAtributo: 2, danoElementoPercent: 5 },
    elemento: 'agua',
    descricao: '+2 Inteligência e +5% dano elemental de Água.',
  },
  {
    id: 'runa-aprendiz-xp',
    nome: 'Runa da Aurora Menor',
    tier: 'menor',
    slotsPermitidos: ['acessorio'],
    efeito: { bonusXpPercent: 4 },
    elemento: 'sagrado',
    descricao: '+4% de XP base e de classe.',
  },

  // === TIER MAIOR (5) — Dropam em Masmorras ===
  {
    id: 'runa-furia-maior',
    nome: 'Runa da Fúria Maior',
    tier: 'maior',
    slotsPermitidos: ['arma'],
    efeito: { atributo: 'forca', valorAtributo: 5, critico: 5 },
    elemento: 'fogo',
    descricao: '+5 Força e +5% Crítico.',
  },
  {
    id: 'runa-sanguessuga-maior',
    nome: 'Runa Sombria Maior',
    tier: 'maior',
    slotsPermitidos: ['arma'],
    efeito: { rouboVidaPercent: 3, ataqueBonus: 14 },
    elemento: 'sombra',
    descricao: '+3% Roubo de Vida e +14 Ataque.',
  },
  {
    id: 'runa-bencao-maior',
    nome: 'Runa da Luz Maior',
    tier: 'maior',
    slotsPermitidos: ['armadura'],
    efeito: { atributo: 'vitalidade', valorAtributo: 5, defesaBonus: 22 },
    elemento: 'sagrado',
    descricao: '+5 Vitalidade e +22 Defesa.',
  },
  {
    id: 'runa-arcana-maior',
    nome: 'Runa Arcana Maior',
    tier: 'maior',
    slotsPermitidos: ['arma', 'acessorio'],
    efeito: { atributo: 'inteligencia', valorAtributo: 5, danoElementoPercent: 10 },
    elemento: 'vento',
    descricao: '+5 Inteligência e +10% dano elemental de Vento.',
  },
  {
    id: 'runa-fortuna-maior',
    nome: 'Runa da Fortuna Maior',
    tier: 'maior',
    slotsPermitidos: ['acessorio'],
    efeito: { atributo: 'sorte', valorAtributo: 4, bonusDropPercent: 4 },
    descricao: '+4 Sorte e +4% chance de drop.',
  },

  // === TIER ANCESTRAL (5) — Raide e Chefe de Mundo ===
  {
    id: 'runa-sol-ancestral',
    nome: 'Runa Solar Ancestral',
    tier: 'ancestral',
    slotsPermitidos: ['arma'],
    efeito: { atributo: 'forca', valorAtributo: 9, ataqueBonus: 35, danoElementoPercent: 15 },
    elemento: 'fogo',
    descricao: '+9 Força, +35 Ataque e +15% dano de Fogo.',
  },
  {
    id: 'runa-eclipse-ancestral',
    nome: 'Runa do Eclipse Ancestral',
    tier: 'ancestral',
    slotsPermitidos: ['arma'],
    efeito: { critico: 10, rouboVidaPercent: 5 },
    elemento: 'sombra',
    descricao: '+10% Crítico e +5% Roubo de Vida.',
  },
  {
    id: 'runa-egide-ancestral',
    nome: 'Runa da Égide Ancestral',
    tier: 'ancestral',
    slotsPermitidos: ['armadura'],
    efeito: { atributo: 'vitalidade', valorAtributo: 9, defesaBonus: 45 },
    elemento: 'terra',
    descricao: '+9 Vitalidade e +45 Defesa.',
  },
  {
    id: 'runa-sabedoria-ancestral',
    nome: 'Runa Estelar Ancestral',
    tier: 'ancestral',
    slotsPermitidos: ['acessorio'],
    efeito: { atributo: 'inteligencia', valorAtributo: 8, bonusXpPercent: 10 },
    elemento: 'sagrado',
    descricao: '+8 Inteligência e +10% XP.',
  },
  {
    id: 'runa-tesouro-ancestral',
    nome: 'Runa Áurea Ancestral',
    tier: 'ancestral',
    slotsPermitidos: ['acessorio'],
    efeito: { atributo: 'sorte', valorAtributo: 8, bonusDropPercent: 6 },
    descricao: '+8 Sorte e +6% chance de drop.',
  },
];

export const PALAVRAS_RUNICAS: PalavraRunicaDef[] = [
  {
    id: 'palavra-chama-viva',
    nome: 'Chama Viva',
    runasExigidas: ['runa-forca-menor', 'runa-furia-maior'],
    descricao: '+20 Ataque físico e +4% Crítico ao combinar Brasa Menor + Fúria Maior.',
    efeito: { ataqueBonus: 20, critico: 4 },
  },
  {
    id: 'palavra-pacto-sombrio',
    nome: 'Pacto Sombrio',
    runasExigidas: ['runa-sanguessuga-maior', 'runa-eclipse-ancestral'],
    descricao: '+3% Roubo de Vida e +6% Crítico ao combinar Sombria Maior + Eclipse Ancestral.',
    efeito: { rouboVidaPercent: 3, critico: 6 },
  },
  {
    id: 'palavra-bastião-eterno',
    nome: 'Bastião Eterno',
    runasExigidas: ['runa-vitalidade-menor', 'runa-egide-ancestral'],
    descricao: '+35 Defesa e +5 Vitalidade ao combinar Rocha Menor + Égide Ancestral.',
    efeito: { defesaBonus: 35, atributo: 'vitalidade', valorAtributo: 5 },
  },
  {
    id: 'palavra-mente-clara',
    nome: 'Mente Clara',
    runasExigidas: ['runa-intelecto-menor', 'runa-arcana-maior'],
    descricao: '+5 Inteligência e +15 Ataque ao combinar Maré Menor + Arcana Maior.',
    efeito: { atributo: 'inteligencia', valorAtributo: 5, ataqueBonus: 15 },
  },
  {
    id: 'palavra-estrela-guia',
    nome: 'Estrela Guia',
    runasExigidas: ['runa-aprendiz-xp', 'runa-sabedoria-ancestral'],
    descricao: '+8% XP adicional e +4% Drop ao combinar Aurora Menor + Estelar Ancestral.',
    efeito: { bonusXpPercent: 8, bonusDropPercent: 4 },
  },
];

export function buscarRunaPorId(id: string): RunaDef | undefined {
  return RUNAS.find((r) => r.id === id);
}

export function detectarPalavrasRunicasNoItem(
  runas: string[] | undefined
): PalavraRunicaDef[] {
  if (!runas || runas.length < 2) return [];
  const set = new Set(runas);
  return PALAVRAS_RUNICAS.filter(
    (p) => set.has(p.runasExigidas[0]) && set.has(p.runasExigidas[1])
  );
}
