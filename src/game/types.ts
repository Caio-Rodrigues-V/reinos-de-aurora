import type {
  CategoriaItem,
  RaridadeItem,
  SlotEquipamento,
} from './data/items';

export type AtributoId =
  | 'forca'
  | 'agilidade'
  | 'vitalidade'
  | 'inteligencia'
  | 'destreza'
  | 'sorte';

export type ClasseId =
  | 'aprendiz'
  | 'aprendiz-celeste'
  | 'espadachim'
  | 'arcanista'
  | 'batedor'
  | 'trapaceiro'
  | 'clerigo'
  | 'mercador'
  | 'paladino'
  | 'berserker'
  | 'elementalista'
  | 'sabio'
  | 'cacador'
  | 'menestrel'
  | 'sombra'
  | 'saqueador'
  | 'sacerdote'
  | 'monge'
  | 'ferreiro'
  | 'alquimista'
  | 'guardiao-celeste'
  | 'lorde-carmesim'
  | 'arquimago-prismatico'
  | 'oraculo-arcano'
  | 'patrulheiro-estelar'
  | 'bardo-da-aurora'
  | 'lamina-do-eclipse'
  | 'barao-das-sombras'
  | 'arauto-da-luz'
  | 'asceta-celeste'
  | 'mestre-forjador'
  | 'grande-transmutador';

export interface ProvaClasseAtiva {
  classeAlvoId: ClasseId;
  abatesAtual: number;
}

export type Atributos = Record<AtributoId, number>;

export interface EstatisticasDerivadas {
  ataqueFisico: number;
  ataqueMagico: number;
  precisao: number;
  esquiva: number;
  critico: number;
  defesaFisica: number;
  defesaMagica: number;
  velocidadeAtaque: number;
  hpMaximo: number;
  spMaximo: number;
}

export interface SlotDistribuicao {
  id: 1 | 2 | 3 | 4;
  atributos: Atributos | null;
  salvoEm: string | null;
}

export type QualidadeCraft = 'comum' | 'bom' | 'excelente' | 'obra_prima';

export interface ItemNaMochila {
  uid: number;
  itemId: string;
  nome: string;
  categoria: CategoriaItem;
  raridade: RaridadeItem;
  quantidade: number;
  pesoUnitario: number;
  nivelRefino: number;
  slotsCarta: number;
  cartasEncaixadas: string[];
  encanto?: { atributo: AtributoId; valor: number };
  qualidade?: QualidadeCraft;
  forjadoPor?: string;
  slotsRuna?: number;
  runas?: string[];
  travado?: boolean;
  durabilidade?: number;
  pesadelo?: boolean;
}

export type EquipamentosPersonagem = Record<
  SlotEquipamento,
  ItemNaMochila | null
>;

export interface Personagem {
  nome: string;
  classe: ClasseId;
  nivelBase: number;
  xpBase: number;
  xpBaseProximo: number;
  nivelClasse: number;
  xpClasse: number;
  xpClasseProximo: number;
  coroas: number;
  hp: number;
  sp: number;
  atributos: Atributos;
  pontosAtributoLivres: number;
  pontosHabilidadeLivres: number;
  habilidadesAprendidas: Record<string, number>;
  provaClasseAtiva: ProvaClasseAtiva | null;
  slotsDistribuicao: SlotDistribuicao[];
  mochila: ItemNaMochila[];
  equipamentos: EquipamentosPersonagem;
  proximoItemUid: number;
  cartasLivres: Record<string, number>;
  cartasBrilhantes?: Record<string, number>;
  combosDescobertos?: string[];
  albumCartas: Record<string, number>;
  abatesSemCarta: Record<string, number>;
  renascimentos: number;
  almasEstelares: number;
  transcendido: boolean;
  visualAprendizId?: string;
  paletaCabelo?: string;
  paletaRoupa?: string;
  caminhoClassePretendido?: ClasseId;
  selosCaca?: number;
  titulo?: string | null;
  frasePerfil?: string;
  criadoEmIso?: string;
  buffsTemporarios?: {
    xpAteMs?: number;
    cartaAteMs?: number;
  };
  mascotes?: Record<string, { fome: number; intimidade: number; evoluido?: boolean }>;
  mascoteAtivoId?: string | null;
  montarias?: string[];
  montariaAtivaId?: string | null;
  expansaoPeso?: number;
  cosmeticosComprados?: string[];
  cosmeticosEquipados?: Partial<Record<string, string | null>>;
  comprasDiariasLoja?: { data: string; itens: Record<string, number> };
  bonusConquistaXpPercent?: number;
}
