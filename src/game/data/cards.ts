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
  {
    id: 'carta-sapo-nevoa',
    nome: 'Carta de Sapo-Névoa',
    monstroId: 'sapo-nevoa',
    monstroNome: 'Sapo-Névoa',
    chanceDropPercent: 0.02,
    slotPermitido: 'cabeca',
    efeitoDescricao: '+5 Vitalidade e +20% de dano contra Sapo-Névoa.',
    efeito: {
      bonusAtributos: { vitalidade: 5 },
      danoExtraMonstroId: 'sapo-nevoa',
      danoExtraPercent: 20,
    },
  },
  {
    id: 'carta-espectro-lama',
    nome: 'Carta de Espectro da Lama',
    monstroId: 'espectro-lama',
    monstroNome: 'Espectro da Lama',
    chanceDropPercent: 0.02,
    slotPermitido: 'capa',
    efeitoDescricao: '+5 Agilidade e +12 Esquiva.',
    efeito: {
      bonusAtributos: { agilidade: 5 },
      esquivaBonus: 12,
    },
  },
  {
    id: 'carta-gargula-quartzo',
    nome: 'Carta de Gárgula de Quartzo',
    monstroId: 'gargula-quartzo',
    monstroNome: 'Gárgula de Quartzo',
    chanceDropPercent: 0.02,
    slotPermitido: 'escudo',
    efeitoDescricao: '+6 Vitalidade e +22 Defesa Física.',
    efeito: {
      bonusAtributos: { vitalidade: 6 },
      defesaBonus: 22,
    },
  },
  {
    id: 'carta-lanceiro-espelho',
    nome: 'Carta de Lanceiro Espelhado',
    monstroId: 'lanceiro-espelho',
    monstroNome: 'Lanceiro Espelhado',
    chanceDropPercent: 0.02,
    slotPermitido: 'arma',
    efeitoDescricao: '+28 Ataque Físico e +8% Crítico.',
    efeito: {
      ataqueBonus: 28,
      criticoBonus: 8,
    },
  },
  {
    id: 'carta-cao-magma',
    nome: 'Carta de Cão de Magma',
    monstroId: 'cao-magma',
    monstroNome: 'Cão de Magma',
    chanceDropPercent: 0.02,
    slotPermitido: 'acessorio',
    efeitoDescricao: '+7 Força, +15 Ataque Físico e +20% de dano contra Cão de Magma.',
    efeito: {
      bonusAtributos: { forca: 7 },
      ataqueBonus: 15,
      danoExtraMonstroId: 'cao-magma',
      danoExtraPercent: 20,
    },
  },
  {
    id: 'carta-colosso-ferro',
    nome: 'Carta de Colosso de Ferro',
    monstroId: 'colosso-ferro',
    monstroNome: 'Colosso de Ferro',
    chanceDropPercent: 0.02,
    slotPermitido: 'armadura',
    efeitoDescricao: '+8 Vitalidade e +25 Defesa Física.',
    efeito: {
      bonusAtributos: { vitalidade: 8 },
      defesaBonus: 25,
    },
  },
  {
    id: 'carta-grifo-aurora',
    nome: 'Carta de Grifo da Aurora',
    monstroId: 'grifo-aurora',
    monstroNome: 'Grifo da Aurora',
    chanceDropPercent: 0.02,
    slotPermitido: 'botas',
    efeitoDescricao: '+7 Agilidade, +7 Destreza e +15 Esquiva.',
    efeito: {
      bonusAtributos: { agilidade: 7, destreza: 7 },
      esquivaBonus: 15,
    },
  },
  {
    id: 'carta-guardiao-astral',
    nome: 'Carta de Guardião Astral',
    monstroId: 'guardiao-astral',
    monstroNome: 'Guardião Astral',
    chanceDropPercent: 0.02,
    slotPermitido: 'qualquer',
    efeitoDescricao: '+6 em todos os atributos e Roubo de HP de 5%.',
    efeito: {
      bonusAtributos: {
        forca: 6,
        agilidade: 6,
        vitalidade: 6,
        inteligencia: 6,
        destreza: 6,
        sorte: 6,
      },
      rouboHpPercent: 5,
    },
  },
  // 8 Cartas de Chefe (chance 1%)
  {
    id: 'carta-chefe-besouro-rei',
    nome: 'Carta do Rei Carapaça',
    monstroId: 'chefe-besouro-rei',
    monstroNome: 'Rei Carapaça',
    chanceDropPercent: 1,
    slotPermitido: 'escudo',
    efeitoDescricao: '+6 Vitalidade e +20 Defesa Física.',
    efeito: { bonusAtributos: { vitalidade: 6 }, defesaBonus: 20 },
  },
  {
    id: 'carta-chefe-anciao-nevoa',
    nome: 'Carta do Ancião da Névoa',
    monstroId: 'chefe-anciao-nevoa',
    monstroNome: 'Ancião da Névoa',
    chanceDropPercent: 1,
    slotPermitido: 'capa',
    efeitoDescricao: '+8 Inteligência e +18 Esquiva.',
    efeito: { bonusAtributos: { inteligencia: 8 }, esquivaBonus: 18 },
  },
  {
    id: 'carta-chefe-guardiao-solis',
    nome: 'Carta do Colosso de Solis',
    monstroId: 'chefe-guardiao-solis',
    monstroNome: 'Colosso de Solis',
    chanceDropPercent: 1,
    slotPermitido: 'armadura',
    efeitoDescricao: '+10 Vitalidade e +35 Defesa Física.',
    efeito: { bonusAtributos: { vitalidade: 10 }, defesaBonus: 35 },
  },
  {
    id: 'carta-chefe-dragao-bruma',
    nome: 'Carta da Serpe Glacial',
    monstroId: 'chefe-dragao-bruma',
    monstroNome: 'Serpe Glacial',
    chanceDropPercent: 1,
    slotPermitido: 'botas',
    efeitoDescricao: '+10 Agilidade e +10% Crítico.',
    efeito: { bonusAtributos: { agilidade: 10 }, criticoBonus: 10 },
  },
  {
    id: 'carta-chefe-sapo-abissal',
    nome: 'Carta do Senhor do Brejo',
    monstroId: 'chefe-sapo-abissal',
    monstroNome: 'Senhor do Brejo',
    chanceDropPercent: 1,
    slotPermitido: 'cabeca',
    efeitoDescricao: '+12 Vitalidade e Roubo de HP de 4%.',
    efeito: { bonusAtributos: { vitalidade: 12 }, rouboHpPercent: 4 },
  },
  {
    id: 'carta-chefe-samurai-vidro',
    nome: 'Carta do General Espelhado',
    monstroId: 'chefe-samurai-vidro',
    monstroNome: 'General Espelhado',
    chanceDropPercent: 1,
    slotPermitido: 'arma',
    efeitoDescricao: '+45 Ataque Físico e +12% Crítico.',
    efeito: { ataqueBonus: 45, criticoBonus: 12 },
  },
  {
    id: 'carta-chefe-senhor-forja',
    nome: 'Carta do Titã da Forja',
    monstroId: 'chefe-senhor-forja',
    monstroNome: 'Titã da Forja',
    chanceDropPercent: 1,
    slotPermitido: 'acessorio',
    efeitoDescricao: '+12 Força, +12 Inteligência e +30 Ataque.',
    efeito: {
      bonusAtributos: { forca: 12, inteligencia: 12 },
      ataqueBonus: 30,
    },
  },
  {
    id: 'carta-chefe-dragao-estelar',
    nome: 'Carta do Dragão Estelar',
    monstroId: 'chefe-dragao-estelar',
    monstroNome: 'Dragão Estelar',
    chanceDropPercent: 1,
    slotPermitido: 'qualquer',
    efeitoDescricao: '+10 em todos os atributos e Roubo de HP de 7%.',
    efeito: {
      bonusAtributos: {
        forca: 10,
        agilidade: 10,
        vitalidade: 10,
        inteligencia: 10,
        destreza: 10,
        sorte: 10,
      },
      rouboHpPercent: 7,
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
