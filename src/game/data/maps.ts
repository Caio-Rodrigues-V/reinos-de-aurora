export interface DropTabela {
  itemId: string;
  nome: string;
  chancePercent: number;
}

export interface DefinicaoMonstro {
  id: string;
  nome: string;
  nivel: number;
  hpMaximo: number;
  ataque: number;
  defesa: number;
  esquiva: number;
  xpBase: number;
  xpClasse: number;
  coroas: number;
  tabelaDrops: DropTabela[];
}

export interface DefinicaoMapa {
  id: string;
  nome: string;
  nivelMinimo: number;
  descricao: string;
  monstros: DefinicaoMonstro[];
}

export const MAPAS: DefinicaoMapa[] = [
  {
    id: 'campos-de-aurora',
    nome: 'Campos de Aurora',
    nivelMinimo: 1,
    descricao: 'Planície ensolarada com criaturas dóceis para iniciantes.',
    monstros: [
      {
        id: 'gelinho',
        nome: 'Gelinho',
        nivel: 1,
        hpMaximo: 42,
        ataque: 7,
        defesa: 1,
        esquiva: 8,
        xpBase: 18,
        xpClasse: 12,
        coroas: 5,
        tabelaDrops: [
          { itemId: 'gota-gelada', nome: 'Gota Gelada', chancePercent: 35 },
          { itemId: 'frasco-verde', nome: 'Poção de Ervas', chancePercent: 12 },
        ],
      },
      {
        id: 'cogumini',
        nome: 'Cogumíni',
        nivel: 3,
        hpMaximo: 64,
        ataque: 11,
        defesa: 2,
        esquiva: 12,
        xpBase: 28,
        xpClasse: 19,
        coroas: 8,
        tabelaDrops: [
          { itemId: 'esporo-doce', nome: 'Esporo Doce', chancePercent: 30 },
          { itemId: 'chapeu-macio', nome: 'Chapéu Macio', chancePercent: 4 },
        ],
      },
      {
        id: 'besouro-lixa',
        nome: 'Besouro-Lixa',
        nivel: 5,
        hpMaximo: 95,
        ataque: 16,
        defesa: 5,
        esquiva: 15,
        xpBase: 42,
        xpClasse: 28,
        coroas: 13,
        tabelaDrops: [
          { itemId: 'casca-aspera', nome: 'Casca Áspera', chancePercent: 28 },
          { itemId: 'adaga-lixa', nome: 'Adaga de Casca', chancePercent: 2.5 },
        ],
      },
    ],
  },
  {
    id: 'bosque-nebuloso',
    nome: 'Bosque Nebuloso',
    nivelMinimo: 8,
    descricao: 'Mata fechada onde feras rápidas emboscam viajantes.',
    monstros: [
      {
        id: 'lobo-cinza',
        nome: 'Lobo-Cinza',
        nivel: 9,
        hpMaximo: 155,
        ataque: 25,
        defesa: 6,
        esquiva: 26,
        xpBase: 72,
        xpClasse: 48,
        coroas: 22,
        tabelaDrops: [
          { itemId: 'presa-cinza', nome: 'Presa Cinzenta', chancePercent: 32 },
          { itemId: 'couro-leve', nome: 'Couro de Caçador', chancePercent: 3 },
        ],
      },
      {
        id: 'vespa-fagulha',
        nome: 'Vespa-Fagulha',
        nivel: 11,
        hpMaximo: 185,
        ataque: 31,
        defesa: 7,
        esquiva: 36,
        xpBase: 94,
        xpClasse: 62,
        coroas: 27,
        tabelaDrops: [
          { itemId: 'ferrao-quente', nome: 'Ferrão Quente', chancePercent: 26 },
          { itemId: 'po-luminoso', nome: 'Pó Luminoso', chancePercent: 10 },
        ],
      },
      {
        id: 'esporo-sombrio',
        nome: 'Esporo-Sombrio',
        nivel: 13,
        hpMaximo: 230,
        ataque: 36,
        defesa: 10,
        esquiva: 28,
        xpBase: 120,
        xpClasse: 80,
        coroas: 34,
        tabelaDrops: [
          { itemId: 'nucleo-nevoa', nome: 'Núcleo da Névoa', chancePercent: 22 },
          { itemId: 'anel-musgo', nome: 'Anel de Musgo', chancePercent: 1.8 },
        ],
      },
    ],
  },
  {
    id: 'ruinas-de-solis',
    nome: 'Ruínas de Solis',
    nivelMinimo: 18,
    descricao: 'Templo antigo guardado por constructos e morcegos de rubi.',
    monstros: [
      {
        id: 'morcego-rubi',
        nome: 'Morcego-Rubi',
        nivel: 19,
        hpMaximo: 360,
        ataque: 52,
        defesa: 12,
        esquiva: 48,
        xpBase: 195,
        xpClasse: 130,
        coroas: 52,
        tabelaDrops: [
          { itemId: 'asa-rubi', nome: 'Asa Carmesim', chancePercent: 25 },
          { itemId: 'cristal-menor', nome: 'Lasca de Rubi', chancePercent: 6 },
        ],
      },
      {
        id: 'golem-de-barro',
        nome: 'Golem de Barro',
        nivel: 22,
        hpMaximo: 520,
        ataque: 64,
        defesa: 24,
        esquiva: 25,
        xpBase: 260,
        xpClasse: 170,
        coroas: 70,
        tabelaDrops: [
          { itemId: 'nucleo-argila', nome: 'Núcleo de Argila', chancePercent: 28 },
          { itemId: 'escudo-pedra', nome: 'Escudo de Pedra', chancePercent: 1.5 },
        ],
      },
      {
        id: 'sentinela-quebrada',
        nome: 'Sentinela Quebrada',
        nivel: 25,
        hpMaximo: 640,
        ataque: 76,
        defesa: 28,
        esquiva: 40,
        xpBase: 340,
        xpClasse: 220,
        coroas: 92,
        tabelaDrops: [
          { itemId: 'engrenagem-antiga', nome: 'Engrenagem Antiga', chancePercent: 24 },
          { itemId: 'lamina-solis', nome: 'Lâmina de Solis', chancePercent: 1.2 },
        ],
      },
    ],
  },
  {
    id: 'desfiladeiro-da-bruma',
    nome: 'Desfiladeiro da Bruma',
    nivelMinimo: 30,
    descricao: 'Abismo gelado para aventureiros experientes e equipados.',
    monstros: [
      {
        id: 'serpe-de-cinzas',
        nome: 'Serpe de Cinzas',
        nivel: 31,
        hpMaximo: 920,
        ataque: 105,
        defesa: 32,
        esquiva: 62,
        xpBase: 510,
        xpClasse: 340,
        coroas: 140,
        tabelaDrops: [
          { itemId: 'escama-cinza', nome: 'Escama de Cinzas', chancePercent: 26 },
          { itemId: 'manto-bruma', nome: 'Manto da Bruma', chancePercent: 1.2 },
        ],
      },
      {
        id: 'cavaleiro-oco',
        nome: 'Cavaleiro Oco',
        nivel: 34,
        hpMaximo: 1180,
        ataque: 126,
        defesa: 42,
        esquiva: 58,
        xpBase: 670,
        xpClasse: 440,
        coroas: 185,
        tabelaDrops: [
          { itemId: 'elmo-partido', nome: 'Fragmento de Elmo', chancePercent: 22 },
          { itemId: 'espada-vazia', nome: 'Espada do Vazio', chancePercent: 0.9 },
        ],
      },
      {
        id: 'cristalino',
        nome: 'Cristalino',
        nivel: 38,
        hpMaximo: 1450,
        ataque: 148,
        defesa: 48,
        esquiva: 70,
        xpBase: 880,
        xpClasse: 580,
        coroas: 240,
        tabelaDrops: [
          { itemId: 'prisma-aurora', nome: 'Prisma da Aurora', chancePercent: 18 },
          { itemId: 'amuleto-prisma', nome: 'Amuleto Prismático', chancePercent: 0.8 },
        ],
      },
    ],
  },
];

export function buscarMapaPorId(mapaId: string): DefinicaoMapa {
  return MAPAS.find((m) => m.id === mapaId) ?? MAPAS[0];
}
