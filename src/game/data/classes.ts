import type { ModoAtaqueBot } from '../bot';
import type { AtributoId, ClasseId } from '../types';
import { MAPAS } from './maps';
import {
  CAMINHO,
  SKILLS,
  type Elemento,
  type SkillDef,
  type TipoSkill,
} from './skills';

export type TipoHabilidade = TipoSkill;
export type TipoArma = 'adaga' | 'espada' | 'cajado' | 'arco' | 'maca' | 'machado';

export interface BonusPassivoHabilidade {
  ataqueFisicoPorNivel?: number;
  ataqueMagicoPorNivel?: number;
  defesaFisicaPorNivel?: number;
  esquivaPorNivel?: number;
  criticoPorNivel?: number;
  velocidadeAtaquePorNivel?: number;
  hpMaximoPorNivel?: number;
}

export interface DefinicaoHabilidade {
  id: string;
  nome: string;
  classe: string;
  tipo: TipoHabilidade;
  elemento: Elemento;
  nivelMaximo: number;
  custoSp: number;
  recargaTicks: number;
  multiplicadorDano: number;
  usaAtaqueMagico?: boolean;
  curaHpBase?: number;
  bonusPassivo?: BonusPassivoHabilidade;
  descricao: string;
  requisitos?: { id: string; nivel: number }[];
}

export interface ProvaClasse {
  monstroId: string;
  monstroNome: string;
  quantidadeAbates: number;
  itemId: string;
  itemNome: string;
  quantidadeItem: number;
  custoCoroas?: number;
}

export interface PerfilBotSugerido {
  modo: ModoAtaqueBot;
  rotacaoHabilidades: string[];
  reservaSpBuffs: number;
  pocaoHpPercent: number;
  pocaoSpPercent: number;
}

export interface DefinicaoClasseCompleta {
  id: ClasseId;
  nome: string;
  classeAnterior?: ClasseId;
  nivelClasseMaximo: number;
  multiplicadorHp: number;
  multiplicadorSp: number;
  armasPermitidas: TipoArma[];
  atributosClasse?: [AtributoId, AtributoId];
  descricao: string;
  prova?: ProvaClasse;
  habilidades: DefinicaoHabilidade[];
  perfilBotSugerido?: PerfilBotSugerido;
}

function derivarBonusPassivo(sk: SkillDef): BonusPassivoHabilidade | undefined {
  if (sk.tipo !== 'passiva') return undefined;
  const txt = sk.efeito.toLowerCase();
  const bonus: BonusPassivoHabilidade = {};
  if (txt.includes('atq mágico') || txt.includes('atqm')) {
    bonus.ataqueMagicoPorNivel = 4;
  } else if (txt.includes('atq')) {
    bonus.ataqueFisicoPorNivel = 4;
  }
  if (txt.includes('def')) bonus.defesaFisicaPorNivel = 2;
  if (txt.includes('esquiva')) bonus.esquivaPorNivel = 3;
  if (txt.includes('crítico') || txt.includes('critico')) bonus.criticoPorNivel = 1.5;
  if (txt.includes('hp máx') || txt.includes('hp max')) bonus.hpMaximoPorNivel = 18;
  if (txt.includes('velocidade')) bonus.velocidadeAtaquePorNivel = 0.04;
  if (Object.keys(bonus).length === 0) {
    bonus.ataqueFisicoPorNivel = 2;
  }
  return bonus;
}

function converterSkill(sk: SkillDef): DefinicaoHabilidade {
  const usaMagia =
    sk.efeito.toLowerCase().includes('atq mágico') ||
    sk.classe === 'arcanista' ||
    sk.classe === 'elementalista' ||
    sk.classe === 'sabio' ||
    sk.classe === 'arquimago-prismatico' ||
    sk.classe === 'oraculo-arcano';
  const ehCura = sk.tipo === 'cura';
  const ehOfensiva = sk.tipo === 'ativa' || sk.tipo === 'area';

  return {
    id: sk.id,
    nome: sk.nome,
    classe: sk.classe,
    tipo: sk.tipo,
    elemento: sk.elemento,
    nivelMaximo: sk.nivelMax,
    custoSp: sk.sp,
    recargaTicks: Math.round(sk.recargaSeg * 4),
    multiplicadorDano: ehOfensiva ? (sk.tipo === 'area' ? 2.1 : 1.65) : 0,
    usaAtaqueMagico: usaMagia,
    curaHpBase: ehCura ? 45 : undefined,
    bonusPassivo: derivarBonusPassivo(sk),
    descricao: sk.efeito,
    requisitos: sk.requisitos,
  };
}

function skillsDaClasse(classeId: string): DefinicaoHabilidade[] {
  return SKILLS.filter((s) => s.classe === classeId).map(converterSkill);
}

const PROVAS_2A: Record<string, ProvaClasse> = {
  paladino: {
    monstroId: 'cavaleiro-oco',
    monstroNome: 'Cavaleiro Oco',
    quantidadeAbates: 30,
    itemId: 'elmo-partido',
    itemNome: 'Fragmento de Elmo',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  berserker: {
    monstroId: 'cavaleiro-oco',
    monstroNome: 'Cavaleiro Oco',
    quantidadeAbates: 30,
    itemId: 'elmo-partido',
    itemNome: 'Fragmento de Elmo',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  elementalista: {
    monstroId: 'cristalino',
    monstroNome: 'Cristalino',
    quantidadeAbates: 30,
    itemId: 'prisma-aurora',
    itemNome: 'Prisma da Aurora',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  sabio: {
    monstroId: 'cristalino',
    monstroNome: 'Cristalino',
    quantidadeAbates: 30,
    itemId: 'prisma-aurora',
    itemNome: 'Prisma da Aurora',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  cacador: {
    monstroId: 'serpe-de-cinzas',
    monstroNome: 'Serpe de Cinzas',
    quantidadeAbates: 30,
    itemId: 'escama-cinza',
    itemNome: 'Escama de Cinzas',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  menestrel: {
    monstroId: 'serpe-de-cinzas',
    monstroNome: 'Serpe de Cinzas',
    quantidadeAbates: 30,
    itemId: 'escama-cinza',
    itemNome: 'Escama de Cinzas',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  sombra: {
    monstroId: 'espectro-lama',
    monstroNome: 'Espectro da Lama',
    quantidadeAbates: 30,
    itemId: 'veu-cinza',
    itemNome: 'Véu Cinzento',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  saqueador: {
    monstroId: 'espectro-lama',
    monstroNome: 'Espectro da Lama',
    quantidadeAbates: 30,
    itemId: 'veu-cinza',
    itemNome: 'Véu Cinzento',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  sacerdote: {
    monstroId: 'sapo-nevoa',
    monstroNome: 'Sapo-Névoa',
    quantidadeAbates: 30,
    itemId: 'muco-prata',
    itemNome: 'Essência do Brejo',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  monge: {
    monstroId: 'sapo-nevoa',
    monstroNome: 'Sapo-Névoa',
    quantidadeAbates: 30,
    itemId: 'muco-prata',
    itemNome: 'Essência do Brejo',
    quantidadeItem: 5,
    custoCoroas: 0,
  },
  ferreiro: {
    monstroId: 'sentinela-quebrada',
    monstroNome: 'Sentinela Quebrada',
    quantidadeAbates: 60,
    itemId: 'engrenagem-antiga',
    itemNome: 'Engrenagem Antiga',
    quantidadeItem: 10,
    custoCoroas: 5000,
  },
  alquimista: {
    monstroId: 'sentinela-quebrada',
    monstroNome: 'Sentinela Quebrada',
    quantidadeAbates: 60,
    itemId: 'engrenagem-antiga',
    itemNome: 'Engrenagem Antiga',
    quantidadeItem: 10,
    custoCoroas: 5000,
  },
};

function provaTranscendidaPorSegunda(segundaId: string): ProvaClasse | undefined {
  const prova2a = PROVAS_2A[segundaId];
  if (!prova2a) return undefined;
  const mapa = MAPAS.find((m) =>
    m.monstros.some((mon) => mon.id === prova2a.monstroId)
  );
  if (!mapa) return undefined;
  const mat =
    mapa.chefe.tabelaDrops.find((d) => d.chancePercent >= 100) ??
    mapa.chefe.tabelaDrops[0];
  if (!mat) return undefined;
  return {
    monstroId: mapa.chefe.id,
    monstroNome: mapa.chefe.nome,
    quantidadeAbates: 1,
    itemId: mat.itemId,
    itemNome: mat.nome,
    quantidadeItem: 1,
  };
}

const BASE_CLASSES: Record<string, DefinicaoClasseCompleta> = {
  aprendiz: {
    id: 'aprendiz',
    nome: 'Aprendiz',
    nivelClasseMaximo: 10,
    multiplicadorHp: 1.0,
    multiplicadorSp: 1.0,
    armasPermitidas: ['adaga', 'espada', 'maca'],
    descricao: 'Ponto de partida nos Reinos de Aurora.',
    habilidades: skillsDaClasse('aprendiz'),
  },
  'aprendiz-celeste': {
    id: 'aprendiz-celeste',
    nome: 'Aprendiz Celeste',
    nivelClasseMaximo: 10,
    multiplicadorHp: 1.15,
    multiplicadorSp: 1.15,
    armasPermitidas: ['adaga', 'espada', 'maca', 'cajado', 'arco', 'machado'],
    descricao: 'Viajante renascido pronto para trilhar as classes Transcendidas.',
    habilidades: skillsDaClasse('aprendiz'),
  },
  espadachim: {
    id: 'espadachim',
    nome: 'Espadachim',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.25,
    multiplicadorSp: 0.95,
    armasPermitidas: ['espada', 'adaga', 'machado'],
    atributosClasse: ['forca', 'vitalidade'],
    descricao: 'Espada e armadura.',
    prova: {
      monstroId: 'besouro-lixa',
      monstroNome: 'Besouro-Lixa',
      quantidadeAbates: 15,
      itemId: 'casca-aspera',
      itemNome: 'Casca Áspera',
      quantidadeItem: 3,
      custoCoroas: 0,
    },
    habilidades: skillsDaClasse('espadachim'),
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['explosao-de-aco', 'golpe-pesado'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 45,
      pocaoSpPercent: 40,
    },
  },
  arcanista: {
    id: 'arcanista',
    nome: 'Arcanista',
    nivelClasseMaximo: 40,
    multiplicadorHp: 0.9,
    multiplicadorSp: 1.45,
    armasPermitidas: ['cajado', 'adaga'],
    atributosClasse: ['inteligencia', 'destreza'],
    descricao: 'Magia elemental.',
    prova: {
      monstroId: 'cogumini',
      monstroNome: 'Cogumíni',
      quantidadeAbates: 15,
      itemId: 'esporo-doce',
      itemNome: 'Esporo Doce',
      quantidadeItem: 5,
      custoCoroas: 0,
    },
    habilidades: skillsDaClasse('arcanista'),
    perfilBotSugerido: {
      modo: 'so_habilidades',
      rotacaoHabilidades: ['chuva-de-brasas', 'seta-de-brasa', 'lanca-de-gelo'],
      reservaSpBuffs: 15,
      pocaoHpPercent: 55,
      pocaoSpPercent: 60,
    },
  },
  batedor: {
    id: 'batedor',
    nome: 'Batedor',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.05,
    multiplicadorSp: 1.1,
    armasPermitidas: ['arco', 'adaga'],
    atributosClasse: ['destreza', 'agilidade'],
    descricao: 'Arco e armadilhas.',
    prova: {
      monstroId: 'lobo-cinza',
      monstroNome: 'Lobo-Cinza',
      quantidadeAbates: 12,
      itemId: 'presa-cinza',
      itemNome: 'Presa Cinzenta',
      quantidadeItem: 3,
      custoCoroas: 0,
    },
    habilidades: skillsDaClasse('batedor'),
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['chuva-de-flechas', 'disparo-duplo'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 45,
      pocaoSpPercent: 45,
    },
  },
  trapaceiro: {
    id: 'trapaceiro',
    nome: 'Trapaceiro',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.05,
    multiplicadorSp: 1.05,
    armasPermitidas: ['adaga', 'espada', 'arco'],
    atributosClasse: ['agilidade', 'sorte'],
    descricao: 'Adaga e roubo.',
    prova: {
      monstroId: 'vespa-fagulha',
      monstroNome: 'Vespa-Fagulha',
      quantidadeAbates: 15,
      itemId: 'ferrao-quente',
      itemNome: 'Ferrão Quente',
      quantidadeItem: 3,
      custoCoroas: 0,
    },
    habilidades: skillsDaClasse('trapaceiro'),
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['golpe-furtivo'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 45,
      pocaoSpPercent: 45,
    },
  },
  clerigo: {
    id: 'clerigo',
    nome: 'Clérigo',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.15,
    multiplicadorSp: 1.35,
    armasPermitidas: ['maca', 'cajado'],
    atributosClasse: ['inteligencia', 'vitalidade'],
    descricao: 'Cura e bênçãos.',
    prova: {
      monstroId: 'gelinho',
      monstroNome: 'Gelinho',
      quantidadeAbates: 20,
      itemId: 'gota-gelada',
      itemNome: 'Gota Gelada',
      quantidadeItem: 5,
      custoCoroas: 300,
    },
    habilidades: skillsDaClasse('clerigo'),
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['cura', 'luz-sagrada'],
      reservaSpBuffs: 30,
      pocaoHpPercent: 40,
      pocaoSpPercent: 55,
    },
  },
  mercador: {
    id: 'mercador',
    nome: 'Mercador',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.15,
    multiplicadorSp: 1.0,
    armasPermitidas: ['machado', 'maca', 'espada', 'adaga'],
    atributosClasse: ['forca', 'destreza'],
    descricao: 'Comércio e carrinho.',
    prova: {
      monstroId: 'cogumini',
      monstroNome: 'Cogumíni',
      quantidadeAbates: 20,
      itemId: 'casca-aspera',
      itemNome: 'Casca Áspera',
      quantidadeItem: 3,
      custoCoroas: 800,
    },
    habilidades: skillsDaClasse('mercador'),
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['carrinho-de-guerra', 'arremesso-de-moedas'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 50,
      pocaoSpPercent: 40,
    },
  },
};

const NOMES_BONITOS: Record<string, string> = {
  paladino: 'Paladino',
  berserker: 'Berserker',
  elementalista: 'Elementalista',
  sabio: 'Sábio',
  cacador: 'Caçador',
  menestrel: 'Menestrel',
  sombra: 'Sombra',
  saqueador: 'Saqueador',
  sacerdote: 'Sacerdote',
  monge: 'Monge',
  ferreiro: 'Ferreiro',
  alquimista: 'Alquimista',
  'guardiao-celeste': 'Guardião Celeste',
  'lorde-carmesim': 'Lorde Carmesim',
  'arquimago-prismatico': 'Arquimago Prismático',
  'oraculo-arcano': 'Oráculo Arcano',
  'patrulheiro-estelar': 'Patrulheiro Estelar',
  'bardo-da-aurora': 'Bardo da Aurora',
  'lamina-do-eclipse': 'Lâmina do Eclipse',
  'barao-das-sombras': 'Barão das Sombras',
  'arauto-da-luz': 'Arauto da Luz',
  'asceta-celeste': 'Asceta Celeste',
  'mestre-forjador': 'Mestre Forjador',
  'grande-transmutador': 'Grande Transmutador',
};

for (const [primeiraId, caminho] of Object.entries(CAMINHO)) {
  const base1 = BASE_CLASSES[primeiraId];
  for (const segId of caminho.segunda) {
    BASE_CLASSES[segId] = {
      id: segId as ClasseId,
      nome: NOMES_BONITOS[segId] ?? segId,
      classeAnterior: primeiraId as ClasseId,
      nivelClasseMaximo: 50,
      multiplicadorHp: base1.multiplicadorHp + 0.2,
      multiplicadorSp: base1.multiplicadorSp + 0.15,
      armasPermitidas: base1.armasPermitidas,
      atributosClasse: base1.atributosClasse,
      descricao: `2ª classe derivada de ${base1.nome}.`,
      prova: PROVAS_2A[segId],
      habilidades: skillsDaClasse(segId),
    };
  }
  for (const [segId, transId] of Object.entries(caminho.transcendida)) {
    const base2 = BASE_CLASSES[segId];
    BASE_CLASSES[transId] = {
      id: transId as ClasseId,
      nome: NOMES_BONITOS[transId] ?? transId,
      classeAnterior: segId as ClasseId,
      nivelClasseMaximo: 50,
      multiplicadorHp: (base2?.multiplicadorHp ?? 1.4) + 0.25,
      multiplicadorSp: (base2?.multiplicadorSp ?? 1.3) + 0.2,
      armasPermitidas: base1.armasPermitidas,
      atributosClasse: base1.atributosClasse,
      descricao: `Classe Transcendida de ${base2?.nome ?? segId}.`,
      prova: provaTranscendidaPorSegunda(segId),
      habilidades: skillsDaClasse(transId),
    };
  }
}

export const CATALOGO_CLASSES = BASE_CLASSES as Record<
  ClasseId,
  DefinicaoClasseCompleta
>;

export const PRIMEIRAS_CLASSES: ClasseId[] = [
  'espadachim',
  'arcanista',
  'batedor',
  'trapaceiro',
  'clerigo',
  'mercador',
];

export const SEGUNDAS_CLASSES_POR_PRIMEIRA: Partial<
  Record<ClasseId, [ClasseId, ClasseId]>
> = Object.fromEntries(
  Object.entries(CAMINHO).map(([k, v]) => [k, v.segunda])
) as Partial<Record<ClasseId, [ClasseId, ClasseId]>>;

export const SEGUNDAS_CLASSES: ClasseId[] = Object.values(CAMINHO).flatMap(
  (c) => c.segunda as ClasseId[]
);

export const TRANSCENDIDAS_POR_SEGUNDA: Partial<Record<ClasseId, ClasseId>> =
  Object.assign(
    {},
    ...Object.values(CAMINHO).map((c) => c.transcendida)
  ) as Partial<Record<ClasseId, ClasseId>>;

export function obterTodasHabilidadesClasse(
  classe: ClasseId
): DefinicaoHabilidade[] {
  const atual = CATALOGO_CLASSES[classe];
  if (!atual) return [];
  const cadeia: DefinicaoHabilidade[][] = [];
  let cursor: DefinicaoClasseCompleta | undefined = atual;
  while (cursor) {
    cadeia.unshift(cursor.habilidades);
    cursor = cursor.classeAnterior
      ? CATALOGO_CLASSES[cursor.classeAnterior]
      : undefined;
  }
  return cadeia.flat();
}

export function buscarHabilidadeClasse(
  classe: ClasseId,
  habilidadeId: string
): DefinicaoHabilidade | undefined {
  return obterTodasHabilidadesClasse(classe).find(
    (h) => h.id === habilidadeId
  );
}
