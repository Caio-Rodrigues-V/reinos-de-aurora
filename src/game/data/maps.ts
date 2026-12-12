export interface DropTabela {
  itemId: string;
  nome: string;
  chancePercent: number;
}

export interface DefinicaoMonstro {
  id: string;
  nome: string;
  sprite?: string;
  nivel: number;
  hpMaximo: number;
  ataque: number;
  defesa: number;
  esquiva: number;
  xpBase: number;
  xpClasse: number;
  coroas: number;
  velocidadeMsPorCelula?: number;
  agressivo?: boolean;
  tabelaDrops: DropTabela[];
}

export interface PropMapa {
  id: string;
  peso: number;
}

export interface DefinicaoMapa {
  id: string;
  nome: string;
  nivelMinimo: number;
  descricao: string;
  tile: string;
  filtroCor?: string;
  props: PropMapa[];
  monstros: DefinicaoMonstro[];
}

export const MAPAS: DefinicaoMapa[] = [
  {
    id: 'campos-de-aurora',
    nome: 'Campos de Aurora',
    nivelMinimo: 1,
    descricao: 'Planície ensolarada com criaturas dóceis para iniciantes.',
    tile: 'campos-de-aurora',
    props: [
      { id: 'flor', peso: 4 },
      { id: 'pedra', peso: 2 },
      { id: 'arbusto', peso: 3 },
    ],
    monstros: [
      {
        id: 'gelinho',
        nome: 'Gelinho',
        sprite: 'gelinho',
        nivel: 1,
        hpMaximo: 42,
        ataque: 7,
        defesa: 1,
        esquiva: 8,
        xpBase: 18,
        xpClasse: 12,
        coroas: 5,
        velocidadeMsPorCelula: 240,
        agressivo: false,
        tabelaDrops: [
          { itemId: 'gota-gelada', nome: 'Gota Gelada', chancePercent: 35 },
          { itemId: 'frasco-verde', nome: 'Poção de Ervas', chancePercent: 12 },
        ],
      },
      {
        id: 'cogumini',
        nome: 'Cogumíni',
        sprite: 'cogumini',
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
        sprite: 'besouro-lixa',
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
    tile: 'bosque-nebuloso',
    props: [
      { id: 'arbusto', peso: 4 },
      { id: 'cogumelo-sombrio', peso: 3 },
      { id: 'pedra', peso: 2 },
    ],
    monstros: [
      {
        id: 'lobo-cinza',
        nome: 'Lobo-Cinza',
        sprite: 'lobo-cinza',
        nivel: 9,
        hpMaximo: 155,
        ataque: 25,
        defesa: 6,
        esquiva: 26,
        xpBase: 72,
        xpClasse: 48,
        coroas: 22,
        velocidadeMsPorCelula: 145,
        agressivo: true,
        tabelaDrops: [
          { itemId: 'presa-cinza', nome: 'Presa Cinzenta', chancePercent: 32 },
          { itemId: 'couro-leve', nome: 'Couro de Caçador', chancePercent: 3 },
        ],
      },
      {
        id: 'vespa-fagulha',
        nome: 'Vespa-Fagulha',
        sprite: 'vespa-fagulha',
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
        sprite: 'esporo-sombrio',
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
    tile: 'ruinas-de-solis',
    props: [
      { id: 'coluna', peso: 3 },
      { id: 'pedra', peso: 4 },
    ],
    monstros: [
      {
        id: 'morcego-rubi',
        nome: 'Morcego-Rubi',
        sprite: 'morcego-rubi',
        nivel: 19,
        hpMaximo: 360,
        ataque: 52,
        defesa: 12,
        esquiva: 48,
        xpBase: 195,
        xpClasse: 130,
        coroas: 52,
        velocidadeMsPorCelula: 140,
        agressivo: true,
        tabelaDrops: [
          { itemId: 'asa-rubi', nome: 'Asa Carmesim', chancePercent: 25 },
          { itemId: 'cristal-menor', nome: 'Lasca de Rubi', chancePercent: 6 },
        ],
      },
      {
        id: 'golem-de-barro',
        nome: 'Golem de Barro',
        sprite: 'golem-de-barro',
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
        sprite: 'sentinela-quebrada',
        nivel: 25,
        hpMaximo: 640,
        ataque: 76,
        defesa: 28,
        esquiva: 40,
        xpBase: 340,
        xpClasse: 220,
        coroas: 92,
        velocidadeMsPorCelula: 185,
        agressivo: true,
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
    tile: 'campos-de-aurora',
    filtroCor: 'rgba(43, 143, 192, 0.35)',
    props: [
      { id: 'pedra', peso: 4 },
      { id: 'coluna', peso: 2 },
    ],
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
  {
    id: 'pantano-de-cinza',
    nome: 'Pântano de Cinza',
    nivelMinimo: 42,
    descricao: 'Brejo sombrio onde criaturas anfíbias e espectros rondam.',
    tile: 'campos-de-aurora',
    filtroCor: 'rgba(106, 63, 168, 0.35)',
    props: [
      { id: 'cogumelo-sombrio', peso: 4 },
      { id: 'arbusto', peso: 2 },
      { id: 'pedra', peso: 2 },
    ],
    monstros: [
      {
        id: 'sapo-nevoa',
        nome: 'Sapo-Névoa',
        nivel: 44,
        hpMaximo: 1950,
        ataque: 175,
        defesa: 54,
        esquiva: 78,
        xpBase: 1250,
        xpClasse: 820,
        coroas: 320,
        tabelaDrops: [
          { itemId: 'muco-prata', nome: 'Essência do Brejo', chancePercent: 25 },
          { itemId: 'minerio-forja', nome: 'Minério de Forja', chancePercent: 8 },
        ],
      },
      {
        id: 'espectro-lama',
        nome: 'Espectro da Lama',
        nivel: 48,
        hpMaximo: 2350,
        ataque: 205,
        defesa: 62,
        esquiva: 86,
        xpBase: 1580,
        xpClasse: 1020,
        coroas: 400,
        tabelaDrops: [
          { itemId: 'veu-cinza', nome: 'Véu Cinzento', chancePercent: 22 },
          { itemId: 'minerio-brilhante', nome: 'Minério Brilhante', chancePercent: 5 },
        ],
      },
    ],
  },
  {
    id: 'cidadela-de-vidro',
    nome: 'Cidadela de Vidro',
    nivelMinimo: 56,
    descricao: 'Fortaleza translúcida protegida por guardiões de quartzo.',
    tile: 'campos-de-aurora',
    filtroCor: 'rgba(111, 216, 247, 0.28)',
    props: [
      { id: 'coluna', peso: 4 },
      { id: 'pedra', peso: 2 },
    ],
    monstros: [
      {
        id: 'gargula-quartzo',
        nome: 'Gárgula de Quartzo',
        nivel: 58,
        hpMaximo: 3400,
        ataque: 265,
        defesa: 82,
        esquiva: 98,
        xpBase: 2400,
        xpClasse: 1550,
        coroas: 580,
        tabelaDrops: [
          { itemId: 'lasca-vidro', nome: 'Lasca de Quartzo', chancePercent: 24 },
          { itemId: 'minerio-brilhante', nome: 'Minério Brilhante', chancePercent: 7 },
        ],
      },
      {
        id: 'lanceiro-espelho',
        nome: 'Lanceiro Espelhado',
        nivel: 63,
        hpMaximo: 4100,
        ataque: 310,
        defesa: 95,
        esquiva: 112,
        xpBase: 3050,
        xpClasse: 1950,
        coroas: 720,
        tabelaDrops: [
          { itemId: 'fragmento-espelho', nome: 'Fragmento Espelhado', chancePercent: 20 },
          { itemId: 'lamina-solis', nome: 'Lâmina de Solis', chancePercent: 1.5 },
        ],
      },
    ],
  },
  {
    id: 'forja-vulcanica',
    nome: 'Forja Vulcânica',
    nivelMinimo: 70,
    descricao: 'Cratera ardente habitada por elementais e feras de magma.',
    tile: 'campos-de-aurora',
    filtroCor: 'rgba(232, 80, 91, 0.35)',
    props: [
      { id: 'pedra', peso: 5 },
      { id: 'coluna', peso: 2 },
    ],
    monstros: [
      {
        id: 'cao-magma',
        nome: 'Cão de Magma',
        nivel: 72,
        hpMaximo: 5600,
        ataque: 390,
        defesa: 115,
        esquiva: 126,
        xpBase: 4400,
        xpClasse: 2800,
        coroas: 980,
        tabelaDrops: [
          { itemId: 'brasa-eterna', nome: 'Brasa Eterna', chancePercent: 22 },
          { itemId: 'minerio-brilhante', nome: 'Minério Brilhante', chancePercent: 10 },
        ],
      },
      {
        id: 'colosso-ferro',
        nome: 'Colosso de Ferro',
        nivel: 78,
        hpMaximo: 6900,
        ataque: 450,
        defesa: 140,
        esquiva: 118,
        xpBase: 5500,
        xpClasse: 3500,
        coroas: 1250,
        tabelaDrops: [
          { itemId: 'nucleo-magma', nome: 'Núcleo de Magma', chancePercent: 18 },
          { itemId: 'espada-vazia', nome: 'Espada do Vazio', chancePercent: 1.1 },
        ],
      },
    ],
  },
  {
    id: 'pico-estelar',
    nome: 'Pico Estelar',
    nivelMinimo: 85,
    descricao: 'Topo mais alto do continente, lar das feras celestes até nível 99.',
    tile: 'campos-de-aurora',
    filtroCor: 'rgba(44, 58, 138, 0.42)',
    props: [
      { id: 'flor', peso: 2 },
      { id: 'coluna', peso: 3 },
      { id: 'pedra', peso: 2 },
    ],
    monstros: [
      {
        id: 'grifo-aurora',
        nome: 'Grifo da Aurora',
        nivel: 89,
        hpMaximo: 9200,
        ataque: 560,
        defesa: 165,
        esquiva: 155,
        xpBase: 7900,
        xpClasse: 5000,
        coroas: 1700,
        tabelaDrops: [
          { itemId: 'pena-estelar', nome: 'Pena Estelar', chancePercent: 20 },
          { itemId: 'amuleto-prisma', nome: 'Amuleto Prismático', chancePercent: 1.2 },
        ],
      },
      {
        id: 'guardiao-astral',
        nome: 'Guardião Astral',
        nivel: 99,
        hpMaximo: 12500,
        ataque: 680,
        defesa: 200,
        esquiva: 172,
        xpBase: 11200,
        xpClasse: 7200,
        coroas: 2400,
        tabelaDrops: [
          { itemId: 'coracao-astral', nome: 'Coração Astral', chancePercent: 16 },
          { itemId: 'minerio-brilhante', nome: 'Minério Brilhante', chancePercent: 14 },
        ],
      },
    ],
  },
];

export function buscarMapaPorId(mapaId: string): DefinicaoMapa {
  return MAPAS.find((m) => m.id === mapaId) ?? MAPAS[0];
}
