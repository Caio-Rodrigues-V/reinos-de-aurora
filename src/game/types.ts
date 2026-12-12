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

export type ClasseId = 'aprendiz';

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
  id: 1 | 2 | 3;
  atributos: Atributos | null;
  salvoEm: string | null;
}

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
  slotsDistribuicao: [SlotDistribuicao, SlotDistribuicao, SlotDistribuicao];
  mochila: ItemNaMochila[];
  equipamentos: EquipamentosPersonagem;
  proximoItemUid: number;
}
