import type { AtributoId, Atributos, ClasseId } from '../types';
import { CATALOGO_CLASSES } from './classes';

export interface DefinicaoAtributo {
  id: AtributoId;
  nome: string;
  sigla: string;
  descricao: string;
}

export const VALOR_INICIAL_ATRIBUTO = 1;
export const VALOR_MAXIMO_ATRIBUTO = 99;
export const PONTOS_INICIAIS_ATRIBUTO = 48;
export const NIVEL_BASE_MAXIMO = 99;

export const ATRIBUTOS_INICIAIS: Atributos = {
  forca: VALOR_INICIAL_ATRIBUTO,
  agilidade: VALOR_INICIAL_ATRIBUTO,
  vitalidade: VALOR_INICIAL_ATRIBUTO,
  inteligencia: VALOR_INICIAL_ATRIBUTO,
  destreza: VALOR_INICIAL_ATRIBUTO,
  sorte: VALOR_INICIAL_ATRIBUTO,
};

export const DEFINICOES_ATRIBUTOS: DefinicaoAtributo[] = [
  {
    id: 'forca',
    nome: 'Força',
    sigla: 'FOR',
    descricao:
      'Aumenta o ataque físico e contribui levemente para a defesa física.',
  },
  {
    id: 'agilidade',
    nome: 'Agilidade',
    sigla: 'AGI',
    descricao:
      'Eleva a esquiva contra ataques e acelera a velocidade de ataque.',
  },
  {
    id: 'vitalidade',
    nome: 'Vitalidade',
    sigla: 'VIT',
    descricao:
      'Amplia o HP máximo e fortalece a defesa física e resistência.',
  },
  {
    id: 'inteligencia',
    nome: 'Inteligência',
    sigla: 'INT',
    descricao:
      'Aumenta o ataque mágico, o SP máximo e a defesa mágica.',
  },
  {
    id: 'destreza',
    nome: 'Destreza',
    sigla: 'DES',
    descricao:
      'Melhora a precisão dos golpes, o ataque físico e a velocidade de ataque.',
  },
  {
    id: 'sorte',
    nome: 'Sorte',
    sigla: 'SOR',
    descricao:
      'Aumenta a chance de acerto crítico e dá bônus leves em ataque e esquiva.',
  },
];

export interface DefinicaoClasse {
  id: ClasseId;
  nome: string;
  nivelClasseMaximo: number;
  multiplicadorHp: number;
  multiplicadorSp: number;
}

export const DEFINICOES_CLASSES: Record<ClasseId, DefinicaoClasse> = {
  aprendiz: CATALOGO_CLASSES.aprendiz,
  espadachim: CATALOGO_CLASSES.espadachim,
  arcanista: CATALOGO_CLASSES.arcanista,
  batedor: CATALOGO_CLASSES.batedor,
  trapaceiro: CATALOGO_CLASSES.trapaceiro,
  clerigo: CATALOGO_CLASSES.clerigo,
  mercador: CATALOGO_CLASSES.mercador,
};

export function xpNecessariaBase(nivelBase: number): number {
  return Math.floor(60 * Math.pow(nivelBase, 1.55) + 40 * nivelBase);
}

export function xpNecessariaClasse(nivelClasse: number): number {
  return Math.floor(45 * Math.pow(nivelClasse, 1.45) + 30 * nivelClasse);
}

export function pontosAtributoPorNivelBase(nivelBase: number): number {
  return 3 + Math.floor((nivelBase - 1) / 5);
}

export function custoProximoPontoAtributo(valorAtual: number): number {
  if (valorAtual >= VALOR_MAXIMO_ATRIBUTO) {
    return 0;
  }
  return 2 + Math.floor((valorAtual - 1) / 10);
}
