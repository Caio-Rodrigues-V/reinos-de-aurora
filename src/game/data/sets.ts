import type { Atributos, Personagem } from '../types';

export interface BonusConjunto {
  ataque?: number;
  defesa?: number;
  critico?: number;
  esquiva?: number;
  atributos?: Partial<Atributos>;
}

export interface DefinicaoConjunto {
  id: string;
  nome: string;
  mapaId: string;
  pecas: string[];
  bonus2: BonusConjunto;
  bonus4: BonusConjunto;
  descricao2: string;
  descricao4: string;
}

export const CONJUNTOS_EQUIPAMENTO: DefinicaoConjunto[] = [
  {
    id: 'set-aurora',
    nome: 'Set da Aurora',
    mapaId: 'campos-de-aurora',
    pecas: ['adaga-lixa', 'chapeu-macio', 'elmo-carapaca', 'bota-aurora'],
    bonus2: { defesa: 8, atributos: { vitalidade: 3 } },
    bonus4: { ataque: 14, critico: 4, atributos: { forca: 4 } },
    descricao2: '2 peças: +8 DEF, +3 VIT',
    descricao4: '4 peças: +14 ATQ, +4% Crítico, +4 FOR',
  },
  {
    id: 'set-lobo',
    nome: 'Set do Lobo',
    mapaId: 'bosque-nebuloso',
    pecas: ['couro-leve', 'anel-musgo', 'manto-anciao', 'bota-lobo'],
    bonus2: { esquiva: 10, atributos: { agilidade: 4 } },
    bonus4: { ataque: 18, critico: 6, atributos: { destreza: 5 } },
    descricao2: '2 peças: +10 Esquiva, +4 AGI',
    descricao4: '4 peças: +18 ATQ, +6% Crítico, +5 DES',
  },
  {
    id: 'set-solis',
    nome: 'Set de Solis',
    mapaId: 'ruinas-de-solis',
    pecas: ['lamina-solis', 'escudo-pedra', 'espada-solis-epica', 'armadura-solis-set'],
    bonus2: { ataque: 20, defesa: 12 },
    bonus4: { ataque: 35, defesa: 20, atributos: { forca: 6, vitalidade: 6 } },
    descricao2: '2 peças: +20 ATQ, +12 DEF',
    descricao4: '4 peças: +35 ATQ, +20 DEF, +6 FOR, +6 VIT',
  },
  {
    id: 'set-bruma',
    nome: 'Set da Bruma',
    mapaId: 'desfiladeiro-da-bruma',
    pecas: ['espada-vazia', 'manto-bruma', 'botas-bruma-epica', 'elmo-bruma-set'],
    bonus2: { esquiva: 15, critico: 5 },
    bonus4: { ataque: 40, esquiva: 20, atributos: { agilidade: 8, sorte: 6 } },
    descricao2: '2 peças: +15 Esquiva, +5% Crítico',
    descricao4: '4 peças: +40 ATQ, +20 Esquiva, +8 AGI, +6 SOR',
  },
  {
    id: 'set-brejo',
    nome: 'Set do Brejo',
    mapaId: 'pantano-de-cinza',
    pecas: ['anel-brejo-epico', 'capa-brejo-set', 'bota-brejo-set', 'escudo-brejo-set'],
    bonus2: { defesa: 22, atributos: { inteligencia: 6, vitalidade: 6 } },
    bonus4: { ataque: 45, defesa: 30, atributos: { inteligencia: 10 } },
    descricao2: '2 peças: +22 DEF, +6 INT, +6 VIT',
    descricao4: '4 peças: +45 ATQ, +30 DEF, +10 INT',
  },
  {
    id: 'set-cristal',
    nome: 'Set de Cristal',
    mapaId: 'cidadela-de-vidro',
    pecas: ['amuleto-prisma', 'armadura-vidro-epica', 'lamina-cristal-set', 'elmo-cristal-set'],
    bonus2: { critico: 7, defesa: 28 },
    bonus4: { ataque: 60, critico: 10, atributos: { destreza: 10, inteligencia: 8 } },
    descricao2: '2 peças: +7% Crítico, +28 DEF',
    descricao4: '4 peças: +60 ATQ, +10% Crítico, +10 DES, +8 INT',
  },
  {
    id: 'set-vulcao',
    nome: 'Set Vulcânico',
    mapaId: 'forja-vulcanica',
    pecas: ['machado-vulcao-epico', 'armadura-vulcao-set', 'manto-vulcao-set', 'bota-vulcao-set'],
    bonus2: { ataque: 55, atributos: { forca: 10 } },
    bonus4: { ataque: 90, defesa: 40, critico: 8, atributos: { forca: 12, vitalidade: 8 } },
    descricao2: '2 peças: +55 ATQ, +10 FOR',
    descricao4: '4 peças: +90 ATQ, +40 DEF, +8% Crítico, +12 FOR, +8 VIT',
  },
  {
    id: 'set-estelar',
    nome: 'Set Estelar',
    mapaId: 'pico-estelar',
    pecas: ['coroa-estelar-epica', 'lamina-abissal', 'anel-celeste', 'manto-estelar-set'],
    bonus2: { ataque: 80, critico: 10, esquiva: 20 },
    bonus4: {
      ataque: 140,
      defesa: 60,
      critico: 15,
      atributos: { forca: 12, agilidade: 12, inteligencia: 12, destreza: 12 },
    },
    descricao2: '2 peças: +80 ATQ, +10% Crítico, +20 Esquiva',
    descricao4: '4 peças: +140 ATQ, +60 DEF, +15% Crítico, +12 em 4 atributos',
  },
];

export function buscarConjuntoPorItemId(itemId: string): DefinicaoConjunto | undefined {
  return CONJUNTOS_EQUIPAMENTO.find((c) => c.pecas.includes(itemId));
}

export function contarPecasConjuntoEquipadas(
  personagem: Personagem,
  conjunto: DefinicaoConjunto
): number {
  const equipados = new Set<string>();
  for (const item of Object.values(personagem.equipamentos ?? {})) {
    if (item && conjunto.pecas.includes(item.itemId)) {
      equipados.add(item.itemId);
    }
  }
  return equipados.size;
}
