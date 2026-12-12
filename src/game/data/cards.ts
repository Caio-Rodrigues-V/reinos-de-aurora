import type { Atributos } from '../types';
import type { TipoSlotCatalogo } from './items';

export interface EfeitoCarta {
  bonusAtributos?: Partial<Atributos>;
  ataqueBonus?: number;
  defesaBonus?: number;
  criticoBonus?: number;
  esquivaBonus?: number;
  rouboHpPercent?: number;
  danoExtraMonstroId?: string;
  danoExtraPercent?: number;
}

export interface DefinicaoCarta {
  id: string;
  nome: string;
  monstroId: string;
  monstroNome: string;
  chanceDropPercent: number; // 0.01% a 0.05%
  slotPermitido: TipoSlotCatalogo | 'qualquer';
  efeitoDescricao: string;
  efeito: EfeitoCarta;
}

export const CATALOGO_CARTAS: DefinicaoCarta[] = [
  {
    id: 'carta-gelinho',
    nome: 'Carta de Gelinho',
    monstroId: 'gelinho',
    monstroNome: 'Gelinho',
    chanceDropPercent: 0.05,
    slotPermitido: 'qualquer',
    efeitoDescricao: '+3 Força e +10 Ataque Físico.',
    efeito: { bonusAtributos: { forca: 3 }, ataqueBonus: 10 },
  },
  {
    id: 'carta-cogumini',
    nome: 'Carta de Cogumíni',
    monstroId: 'cogumini',
    monstroNome: 'Cogumíni',
    chanceDropPercent: 0.05,
    slotPermitido: 'cabeca',
    efeitoDescricao: '+3 Inteligência e +12 Ataque Mágico.',
    efeito: { bonusAtributos: { inteligencia: 3 }, ataqueBonus: 12 },
  },
  {
    id: 'carta-besouro-lixa',
    nome: 'Carta de Besouro-Lixa',
    monstroId: 'besouro-lixa',
    monstroNome: 'Besouro-Lixa',
    chanceDropPercent: 0.04,
    slotPermitido: 'armadura',
    efeitoDescricao: '+4 Vitalidade e +10 Defesa Física.',
    efeito: { bonusAtributos: { vitalidade: 4 }, defesaBonus: 10 },
  },
  {
    id: 'carta-lobo-cinza',
    nome: 'Carta de Lobo-Cinza',
    monstroId: 'lobo-cinza',
    monstroNome: 'Lobo-Cinza',
    chanceDropPercent: 0.04,
    slotPermitido: 'arma',
    efeitoDescricao: '+20% de dano contra Lobo-Cinza e +4% Crítico.',
    efeito: {
      danoExtraMonstroId: 'lobo-cinza',
      danoExtraPercent: 20,
      criticoBonus: 4,
    },
  },
  {
    id: 'carta-vespa-fagulha',
    nome: 'Carta de Vespa-Fagulha',
    monstroId: 'vespa-fagulha',
    monstroNome: 'Vespa-Fagulha',
    chanceDropPercent: 0.03,
    slotPermitido: 'capa',
    efeitoDescricao: '+4 Agilidade e +12 Esquiva.',
    efeito: { bonusAtributos: { agilidade: 4 }, esquivaBonus: 12 },
  },
  {
    id: 'carta-esporo-sombrio',
    nome: 'Carta de Esporo-Sombrio',
    monstroId: 'esporo-sombrio',
    monstroNome: 'Esporo-Sombrio',
    chanceDropPercent: 0.03,
    slotPermitido: 'acessorio',
    efeitoDescricao: '+3 Destreza e +3 Sorte.',
    efeito: { bonusAtributos: { destreza: 3, sorte: 3 } },
  },
  {
    id: 'carta-morcego-rubi',
    nome: 'Carta de Morcego-Rubi',
    monstroId: 'morcego-rubi',
    monstroNome: 'Morcego-Rubi',
    chanceDropPercent: 0.03,
    slotPermitido: 'arma',
    efeitoDescricao: 'Roubo de HP de 6% do dano causado.',
    efeito: { rouboHpPercent: 6 },
  },
  {
    id: 'carta-golem-barro',
    nome: 'Carta de Golem de Barro',
    monstroId: 'golem-de-barro',
    monstroNome: 'Golem de Barro',
    chanceDropPercent: 0.02,
    slotPermitido: 'escudo',
    efeitoDescricao: '+18 Defesa Física e +20% de dano contra Golem de Barro.',
    efeito: {
      defesaBonus: 18,
      danoExtraMonstroId: 'golem-de-barro',
      danoExtraPercent: 20,
    },
  },
  {
    id: 'carta-sentinela-quebrada',
    nome: 'Carta de Sentinela Quebrada',
    monstroId: 'sentinela-quebrada',
    monstroNome: 'Sentinela Quebrada',
    chanceDropPercent: 0.02,
    slotPermitido: 'botas',
    efeitoDescricao: '+5 Destreza e +8% Crítico.',
    efeito: { bonusAtributos: { destreza: 5 }, criticoBonus: 8 },
  },
  {
    id: 'carta-serpe-cinzas',
    nome: 'Carta de Serpe de Cinzas',
    monstroId: 'serpe-de-cinzas',
    monstroNome: 'Serpe de Cinzas',
    chanceDropPercent: 0.02,
    slotPermitido: 'arma',
    efeitoDescricao: '+25 Ataque Físico e +20% de dano contra Serpe de Cinzas.',
    efeito: {
      ataqueBonus: 25,
      danoExtraMonstroId: 'serpe-de-cinzas',
      danoExtraPercent: 20,
    },
  },
  {
    id: 'carta-cavaleiro-oco',
    nome: 'Carta de Cavaleiro Oco',
    monstroId: 'cavaleiro-oco',
    monstroNome: 'Cavaleiro Oco',
    chanceDropPercent: 0.01,
    slotPermitido: 'armadura',
    efeitoDescricao: '+6 Força, +6 Vitalidade e +15 Defesa Física.',
    efeito: {
      bonusAtributos: { forca: 6, vitalidade: 6 },
      defesaBonus: 15,
    },
  },
  {
    id: 'carta-cristalino',
    nome: 'Carta de Cristalino',
    monstroId: 'cristalino',
    monstroNome: 'Cristalino',
    chanceDropPercent: 0.01,
    slotPermitido: 'qualquer',
    efeitoDescricao: '+4 em todos os atributos e Roubo de HP de 4%.',
    efeito: {
      bonusAtributos: {
        forca: 4,
        agilidade: 4,
        vitalidade: 4,
        inteligencia: 4,
        destreza: 4,
        sorte: 4,
      },
      rouboHpPercent: 4,
    },
  },
];

export function buscarCartaPorId(cartaId: string): DefinicaoCarta | undefined {
  return CATALOGO_CARTAS.find((c) => c.id === cartaId);
}

export function buscarCartaPorMonstroId(
  monstroId: string
): DefinicaoCarta | undefined {
  return CATALOGO_CARTAS.find((c) => c.monstroId === monstroId);
}
