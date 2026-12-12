import { CAMINHO } from './skills';
import type { ClasseId } from '../types';

export interface ArteAtorNinja {
  id: string;
  nomePack: string;
  sheet: string;
  faceset: string;
  linhasWalk: number;
  temAtaque: boolean;
}

export interface ArteMapaNinja {
  tilesetChao: string;
  tileChaoX: number;
  tileChaoY: number;
  tileDetalheX?: number;
  tileDetalheY?: number;
  filtroEscuro: string;
  props: Array<{ x: number; y: number; w: number; h: number }>;
}

const BASE_NINJA = '/assets/ninja';

export const ARTE_CLASSES: Record<string, ArteAtorNinja> = {
  aprendiz: {
    id: 'aprendiz',
    nomePack: 'Boy',
    sheet: `${BASE_NINJA}/Actor/Character/Boy/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/Boy/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
  espadachim: {
    id: 'espadachim',
    nomePack: 'Knight',
    sheet: `${BASE_NINJA}/Actor/Character/Knight/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/Knight/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
  arcanista: {
    id: 'arcanista',
    nomePack: 'SorcererBlack',
    sheet: `${BASE_NINJA}/Actor/Character/SorcererBlack/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/SorcererBlack/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
  batedor: {
    id: 'batedor',
    nomePack: 'Hunter',
    sheet: `${BASE_NINJA}/Actor/Character/Hunter/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/Hunter/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
  trapaceiro: {
    id: 'trapaceiro',
    nomePack: 'NinjaDark',
    sheet: `${BASE_NINJA}/Actor/Character/NinjaDark/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/NinjaDark/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
  clerigo: {
    id: 'clerigo',
    nomePack: 'Princess',
    sheet: `${BASE_NINJA}/Actor/Character/Princess/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/Princess/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
  mercador: {
    id: 'mercador',
    nomePack: 'Noble',
    sheet: `${BASE_NINJA}/Actor/Character/Noble/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/Noble/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  },
};

export const ARTE_MONSTROS: Record<string, ArteAtorNinja> = {
  gelinho: {
    id: 'gelinho',
    nomePack: 'Slime',
    sheet: `${BASE_NINJA}/Actor/Monster/Slime/Slime.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Slime/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  cogumini: {
    id: 'cogumini',
    nomePack: 'Mushroom',
    sheet: `${BASE_NINJA}/Actor/Monster/Mushroom/mushroom.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Mushroom/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'besouro-lixa': {
    id: 'besouro-lixa',
    nomePack: 'Larva',
    sheet: `${BASE_NINJA}/Actor/Monster/Larva/Larva.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Larva/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'lobo-cinza': {
    id: 'lobo-cinza',
    nomePack: 'Beast',
    sheet: `${BASE_NINJA}/Actor/Monster/Beast/Beast.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Beast/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'vespa-fagulha': {
    id: 'vespa-fagulha',
    nomePack: 'Flam',
    sheet: `${BASE_NINJA}/Actor/Monster/Flam/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Flam/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'esporo-sombrio': {
    id: 'esporo-sombrio',
    nomePack: 'Mushroom2',
    sheet: `${BASE_NINJA}/Actor/Monster/Mushroom2/mushroom2.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Mushroom2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'morcego-rubi': {
    id: 'morcego-rubi',
    nomePack: 'BlueBat',
    sheet: `${BASE_NINJA}/Actor/Monster/BlueBat/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/BlueBat/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'golem-de-barro': {
    id: 'golem-de-barro',
    nomePack: 'Cyclope',
    sheet: `${BASE_NINJA}/Actor/Monster/Cyclope/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Cyclope/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'sentinela-quebrada': {
    id: 'sentinela-quebrada',
    nomePack: 'Eye',
    sheet: `${BASE_NINJA}/Actor/Monster/Eye/Eye.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Eye/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-besouro-rei': {
    id: 'chefe-besouro-rei',
    nomePack: 'GiantBamboo',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantBamboo/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantBamboo/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-anciao-nevoa': {
    id: 'chefe-anciao-nevoa',
    nomePack: 'GiantSpirit',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantSpirit/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantSpirit/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-guardiao-solis': {
    id: 'chefe-guardiao-solis',
    nomePack: 'DemonCyclop',
    sheet: `${BASE_NINJA}/Actor/Boss/DemonCyclop/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/DemonCyclop/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-dragao-bruma': {
    id: 'chefe-dragao-bruma',
    nomePack: 'DragonBlue',
    sheet: `${BASE_NINJA}/Actor/Boss/DragonBlue/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/DragonBlue/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-sapo-abissal': {
    id: 'chefe-sapo-abissal',
    nomePack: 'GiantFrog2',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantFrog2/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantFrog2/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-samurai-vidro': {
    id: 'chefe-samurai-vidro',
    nomePack: 'GiantBlueSamurai',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantBlueSamurai/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantBlueSamurai/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-senhor-forja': {
    id: 'chefe-senhor-forja',
    nomePack: 'GiantFlam',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantFlam/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantFlam/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'chefe-dragao-estelar': {
    id: 'chefe-dragao-estelar',
    nomePack: 'DragonGreen',
    sheet: `${BASE_NINJA}/Actor/Boss/DragonGreen/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/DragonGreen/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
};

export const ARTE_MAPAS: Record<string, ArteMapaNinja> = {
  'campos-de-aurora': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetField.png`,
    tileChaoX: 16,
    tileChaoY: 64,
    tileDetalheX: 16,
    tileDetalheY: 16,
    filtroEscuro: 'rgba(13, 11, 18, 0.22)',
    props: [
      { x: 0, y: 128, w: 16, h: 16 }, // arbusto
      { x: 0, y: 144, w: 16, h: 16 }, // flor
      { x: 16, y: 144, w: 16, h: 16 }, // flor 2
      { x: 16, y: 0, w: 16, h: 16 }, // arvore pequena
      { x: 0, y: 176, w: 16, h: 16 }, // pedra
    ],
  },
  'bosque-nebuloso': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetField.png`,
    tileChaoX: 16,
    tileChaoY: 112,
    filtroEscuro: 'rgba(13, 11, 18, 0.34)',
    props: [
      { x: 32, y: 0, w: 16, h: 16 }, // arvore seca
      { x: 0, y: 32, w: 32, h: 32 }, // arvore grande
      { x: 16, y: 128, w: 16, h: 16 }, // arbusto escuro
      { x: 16, y: 176, w: 16, h: 16 }, // pedra
    ],
  },
  'ruinas-de-solis': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetFloor.png`,
    tileChaoX: 192,
    tileChaoY: 240,
    tileDetalheX: 208,
    tileDetalheY: 240,
    filtroEscuro: 'rgba(13, 11, 18, 0.32)',
    props: [
      { x: 192, y: 192, w: 32, h: 32 }, // rocha/ruina
      { x: 0, y: 176, w: 16, h: 16 }, // pedra
      { x: 16, y: 176, w: 16, h: 16 }, // pedra 2
      { x: 32, y: 0, w: 16, h: 16 }, // arvore seca
    ],
  },
};

export const ARTE_FX = {
  slash: `${BASE_NINJA}/FX/Slash/SpriteSheetSlash01.png`,
  magic: `${BASE_NINJA}/FX/Magic/Circle/SpriteSheetSpark.png`,
  smoke: `${BASE_NINJA}/FX/Smoke/Smoke/SpriteSheet.png`,
  tilesetNature: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetNature.png`,
};

export const ICONES_HUD_NINJA = {
  mochila: `${BASE_NINJA}/Items/Equipment/Belt/BeltPouch.png`,
  habilidades: `${BASE_NINJA}/Items/Equipment/Book/BookFire.png`,
  ficha: `${BASE_NINJA}/Items/Equipment/Armor/ArmorIron.png`,
  cartas: `${BASE_NINJA}/Items/Resource/BarPurple.png`,
  bot: `${BASE_NINJA}/Items/Equipment/Tool/Hammer.png`,
  cidade: `${BASE_NINJA}/Items/Equipment/Tool/Anvil.png`,
  mapas: `${BASE_NINJA}/Items/Equipment/Shoes/Boots.png`,
  mercado: `${BASE_NINJA}/Items/Resource/BarGold.png`,
  social: `${BASE_NINJA}/Items/Potion/Heart.png`,
  mais: `${BASE_NINJA}/Items/Equipment/Book/BookLight.png`,
  pocaoHp: `${BASE_NINJA}/Items/Potion/LifePot.png`,
  pocaoSp: `${BASE_NINJA}/Items/Potion/WaterPot.png`,
};

export function resolverIdClasseNinja(classe: ClasseId): string {
  if (classe === 'aprendiz' || classe === 'aprendiz-celeste') return 'aprendiz';
  if (classe in ARTE_CLASSES) return classe;
  for (const [primeira, info] of Object.entries(CAMINHO)) {
    if (info.segunda.includes(classe)) return primeira;
    if (Object.values(info.transcendida).includes(classe)) return primeira;
  }
  return 'aprendiz';
}

export function obterArteClasse(classe: ClasseId): ArteAtorNinja {
  return ARTE_CLASSES[resolverIdClasseNinja(classe)] ?? ARTE_CLASSES.aprendiz;
}

export function obterArteMonstro(monstroId: string): ArteAtorNinja {
  return ARTE_MONSTROS[monstroId] ?? ARTE_MONSTROS.gelinho;
}
