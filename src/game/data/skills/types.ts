export type TipoSkill =
  | 'ativa'
  | 'area'
  | 'buff'
  | 'cura'
  | 'passiva'
  | 'invocacao';

export type Elemento =
  | 'neutro'
  | 'fogo'
  | 'agua'
  | 'terra'
  | 'vento'
  | 'sagrado'
  | 'sombra'
  | 'veneno';

export interface SkillPos {
  col: number; // 0..6
  lin: number; // 0..4
}

export interface SkillDef {
  id: string;
  nome: string;
  classe: string;
  tipo: TipoSkill;
  elemento: Elemento;
  nivelMax: number;
  sp: number;
  recargaSeg: number;
  efeito: string;
  pos: SkillPos;
  requisitos?: { id: string; nivel: number }[];
}

export const s = (
  classe: string,
  id: string,
  nome: string,
  tipo: TipoSkill,
  elemento: Elemento,
  nivelMax: number,
  sp: number,
  recargaSeg: number,
  efeito: string,
  pos: SkillPos,
  requisitos?: { id: string; nivel: number }[]
): SkillDef => ({
  id,
  nome,
  classe,
  tipo,
  elemento,
  nivelMax,
  sp,
  recargaSeg,
  efeito,
  pos,
  requisitos,
});

export const CAMINHO: Record<
  string,
  { segunda: [string, string]; transcendida: Record<string, string> }
> = {
  espadachim: {
    segunda: ['paladino', 'berserker'],
    transcendida: {
      paladino: 'guardiao-celeste',
      berserker: 'lorde-carmesim',
    },
  },
  arcanista: {
    segunda: ['elementalista', 'sabio'],
    transcendida: {
      elementalista: 'arquimago-prismatico',
      sabio: 'oraculo-arcano',
    },
  },
  batedor: {
    segunda: ['cacador', 'menestrel'],
    transcendida: {
      cacador: 'patrulheiro-estelar',
      menestrel: 'bardo-da-aurora',
    },
  },
  trapaceiro: {
    segunda: ['sombra', 'saqueador'],
    transcendida: {
      sombra: 'lamina-do-eclipse',
      saqueador: 'barao-das-sombras',
    },
  },
  clerigo: {
    segunda: ['sacerdote', 'monge'],
    transcendida: {
      sacerdote: 'arauto-da-luz',
      monge: 'asceta-celeste',
    },
  },
  mercador: {
    segunda: ['ferreiro', 'alquimista'],
    transcendida: {
      ferreiro: 'mestre-forjador',
      alquimista: 'grande-transmutador',
    },
  },
};

export const COR_ELEMENTO: Record<Elemento, string> = {
  neutro: '#d3d8e2',
  fogo: '#f59e3d',
  agua: '#6fd8f7',
  terra: '#b07a4c',
  vento: '#8fdc5a',
  sagrado: '#ffd75e',
  sombra: '#b57cf0',
  veneno: '#ff94bd',
};
