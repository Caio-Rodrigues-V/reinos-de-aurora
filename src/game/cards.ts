import { buscarCartaPorId, buscarCartaPorMonstroId } from './data/cards';
import { buscarDefinicaoItem } from './data/items';
import { MAPAS } from './data/maps';
import { calcularHpMaximo, calcularSpMaximo } from './formulas';
import type { ItemNaMochila, Personagem } from './types';

export interface BonusAlbumMapa {
  mapaId: string;
  mapaNome: string;
  completo: boolean;
  encontradas: number;
  total: number;
  descricao: string;
}

export interface BonusAlbumTotal {
  hpPercent: number;
  spPercent: number;
  esquivaPercent: number;
  ataquePercent: number;
  defesaPercent: number;
  defesaMagicaPercent: number;
  criticoPercent: number;
  ataqueMagicoPercent: number;
  velocidadeAtaquePercent: number;
  danoPercent: number;
  mapas: BonusAlbumMapa[];
}

const BONUS_POR_MAPA: Record<
  string,
  {
    descricao: string;
    aplicar: (tot: BonusAlbumTotal) => void;
  }
> = {
  'campos-de-aurora': {
    descricao: '+2% HP Máximo',
    aplicar: (t) => {
      t.hpPercent += 2;
    },
  },
  'bosque-nebuloso': {
    descricao: '+2% Esquiva',
    aplicar: (t) => {
      t.esquivaPercent += 2;
    },
  },
  'ruinas-de-solis': {
    descricao: '+3% Ataque Físico',
    aplicar: (t) => {
      t.ataquePercent += 3;
    },
  },
  'desfiladeiro-da-bruma': {
    descricao: '+3% Defesa Física e Mágica',
    aplicar: (t) => {
      t.defesaPercent += 3;
    },
  },
  'pantano-de-cinza': {
    descricao: '+5% SP Máximo',
    aplicar: (t) => {
      t.spPercent += 5;
    },
  },
  'dunas-de-ambar': {
    descricao: '+4% Velocidade de Ataque',
    aplicar: (t) => {
      t.velocidadeAtaquePercent += 4;
    },
  },
  'cidadela-de-vidro': {
    descricao: '+4% Crítico',
    aplicar: (t) => {
      t.criticoPercent += 4;
    },
  },
  'catacumbas-esquecidas': {
    descricao: '+4% Defesa Mágica',
    aplicar: (t) => {
      t.defesaMagicaPercent += 4;
    },
  },
  'forja-vulcanica': {
    descricao: '+5% Ataque Físico e Mágico',
    aplicar: (t) => {
      t.ataquePercent += 5;
      t.ataqueMagicoPercent += 5;
    },
  },
  'pico-estelar': {
    descricao: '+5% Dano',
    aplicar: (t) => {
      t.danoPercent += 5;
    },
  },
  'ilha-das-mares': {
    descricao: '+3% Defesa Física',
    aplicar: (t) => {
      t.defesaPercent += 3;
    },
  },
  'floresta-de-bambu': {
    descricao: '+3% Esquiva',
    aplicar: (t) => {
      t.esquivaPercent += 3;
    },
  },
  'tundra-gelida': {
    descricao: '+4% Defesa Mágica',
    aplicar: (t) => {
      t.defesaMagicaPercent += 4;
    },
  },
  'trono-do-dragao': {
    descricao: '+5% Dano',
    aplicar: (t) => {
      t.danoPercent += 5;
    },
  },
};

export function calcularBonusAlbum(personagem: Personagem): BonusAlbumTotal {
  const total: BonusAlbumTotal = {
    hpPercent: 0,
    spPercent: 0,
    esquivaPercent: 0,
    ataquePercent: 0,
    defesaPercent: 0,
    defesaMagicaPercent: 0,
    criticoPercent: 0,
    ataqueMagicoPercent: 0,
    velocidadeAtaquePercent: 0,
    danoPercent: 0,
    mapas: [],
  };

  for (const mapa of MAPAS) {
    const idsMonstros = [...mapa.monstros.map((m) => m.id), mapa.chefe.id];
    const cartasMapa = idsMonstros
      .map((id) => buscarCartaPorMonstroId(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    const encontradas = cartasMapa.filter(
      (c) => (personagem.albumCartas[c.id] ?? 0) > 0
    ).length;
    const completo = cartasMapa.length > 0 && encontradas >= cartasMapa.length;
    const regra = BONUS_POR_MAPA[mapa.id];
    if (completo && regra) {
      regra.aplicar(total);
    }
    total.mapas.push({
      mapaId: mapa.id,
      mapaNome: mapa.nome,
      completo,
      encontradas,
      total: cartasMapa.length,
      descricao: regra?.descricao ?? '',
    });
  }

  return total;
}

export function registrarCartaObtida(
  personagem: Personagem,
  cartaId: string
): void {
  personagem.cartasLivres[cartaId] =
    (personagem.cartasLivres[cartaId] ?? 0) + 1;
  personagem.albumCartas[cartaId] =
    (personagem.albumCartas[cartaId] ?? 0) + 1;
}

export function encaixarCartaNoEquipamento(
  personagem: Personagem,
  cartaId: string,
  equipamentoUid: number
): { sucesso: boolean; mensagem: string } {
  const qtd = personagem.cartasLivres[cartaId] ?? 0;
  if (qtd <= 0) {
    return { sucesso: false, mensagem: 'Você não possui essa carta disponível.' };
  }

  const carta = buscarCartaPorId(cartaId);
  if (!carta) {
    return { sucesso: false, mensagem: 'Carta inválida.' };
  }

  const item: ItemNaMochila | null | undefined =
    personagem.mochila.find((i) => i.uid === equipamentoUid) ??
    Object.values(personagem.equipamentos).find(
      (e) => e?.uid === equipamentoUid
    );

  if (!item || item.categoria !== 'equipamento') {
    return { sucesso: false, mensagem: 'Equipamento não encontrado.' };
  }

  if (item.cartasEncaixadas.length >= item.slotsCarta) {
    return {
      sucesso: false,
      mensagem: `${item.nome} não possui slots livres de carta.`,
    };
  }

  const defItem = buscarDefinicaoItem(item.itemId);
  if (
    carta.slotPermitido !== 'qualquer' &&
    defItem?.slotEquipamento !== carta.slotPermitido
  ) {
    return {
      sucesso: false,
      mensagem: `${carta.nome} só encaixa em ${carta.slotPermitido}.`,
    };
  }

  personagem.cartasLivres[cartaId] -= 1;
  if (personagem.cartasLivres[cartaId] <= 0) {
    delete personagem.cartasLivres[cartaId];
  }

  // Regra: depois de encaixada, a carta não sai.
  item.cartasEncaixadas.push(carta.id);

  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));

  return {
    sucesso: true,
    mensagem: `${carta.nome} encaixada em ${item.nome} permanentemente!`,
  };
}
