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

export interface PropMapaConfig {
  x: number;
  y: number;
  w: number;
  h: number;
  tileset?: string;
  peso?: number;
}

export interface ArteMapaNinja {
  tilesetChao: string;
  tileChaoX: number;
  tileChaoY: number;
  tilesetDetalhe?: string;
  tileDetalheX?: number;
  tileDetalheY?: number;
  filtroEscuro: string;
  particulas?: 'estrelas' | 'brasas';
  props: PropMapaConfig[];
}

const BASE_NINJA = '/assets/ninja';

function actorClasse(id: string, nomePack: string): ArteAtorNinja {
  return {
    id,
    nomePack,
    sheet: `${BASE_NINJA}/Actor/Character/${nomePack}/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Character/${nomePack}/Faceset.png`,
    linhasWalk: 4,
    temAtaque: true,
  };
}

export const VISUAIS_APRENDIZ = [
  { id: 'Boy', nome: 'Viajante' },
  { id: 'EggBoy', nome: 'Aventureiro' },
  { id: 'EggGirl', nome: 'Exploradora' },
  { id: 'Child', nome: 'Novato' },
  { id: 'Eskimo', nome: 'Nômade' },
  { id: 'FighterWhite', nome: 'Discípulo' },
] as const;

export const PALETAS_CABELO = [
  { id: 'padrao', nome: 'Padrão', cor: '#d4a373', filtro: '' },
  { id: 'castanho', nome: 'Castanho', cor: '#6f4e37', filtro: 'sepia(0.35) saturate(1.1)' },
  { id: 'dourado', nome: 'Dourado', cor: '#ffd166', filtro: 'hue-rotate(18deg) saturate(1.3)' },
  { id: 'prata', nome: 'Prata', cor: '#cbd5f0', filtro: 'saturate(0.35) brightness(1.12)' },
  { id: 'rubro', nome: 'Rubro', cor: '#e63946', filtro: 'hue-rotate(-32deg) saturate(1.35)' },
  { id: 'esmeralda', nome: 'Esmeralda', cor: '#52b788', filtro: 'hue-rotate(95deg) saturate(1.2)' },
] as const;

export const PALETAS_ROUPA = [
  { id: 'padrao', nome: 'Padrão', cor: '#8b93a7', filtro: '' },
  { id: 'safira', nome: 'Safira', cor: '#4cc9f0', filtro: 'hue-rotate(170deg) saturate(1.15)' },
  { id: 'carmesim', nome: 'Carmesim', cor: '#c9184a', filtro: 'hue-rotate(-25deg) saturate(1.25)' },
  { id: 'obsidiana', nome: 'Obsidiana', cor: '#3b3f54', filtro: 'brightness(0.84) contrast(1.15)' },
  { id: 'floresta', nome: 'Floresta', cor: '#5fae4f', filtro: 'hue-rotate(78deg) saturate(1.15)' },
  { id: 'ametista', nome: 'Ametista', cor: '#9d4edd', filtro: 'hue-rotate(240deg) saturate(1.2)' },
] as const;

export function montarFiltroPaleta(
  paletaCabelo?: string,
  paletaRoupa?: string
): string {
  const f1 = PALETAS_CABELO.find((p) => p.id === paletaCabelo)?.filtro ?? '';
  const f2 = PALETAS_ROUPA.find((p) => p.id === paletaRoupa)?.filtro ?? '';
  return [f1, f2].filter(Boolean).join(' ');
}

export const ARTE_CLASSES: Record<string, ArteAtorNinja> = {
  aprendiz: actorClasse('aprendiz', 'Boy'),
  'aprendiz-celeste': actorClasse('aprendiz-celeste', 'Child'),
  espadachim: actorClasse('espadachim', 'Knight'),
  paladino: actorClasse('paladino', 'KnightGold'),
  berserker: actorClasse('berserker', 'GladiatorBlue'),
  'guardiao-celeste': actorClasse('guardiao-celeste', 'Samurai'),
  'lorde-carmesim': actorClasse('lorde-carmesim', 'RedGladiator'),
  arcanista: actorClasse('arcanista', 'SorcererBlack'),
  elementalista: actorClasse('elementalista', 'SorcererOrange'),
  sabio: actorClasse('sabio', 'Master'),
  'arquimago-prismatico': actorClasse('arquimago-prismatico', 'NinjaMageBlack'),
  'oraculo-arcano': actorClasse('oraculo-arcano', 'NinjaMageOrange'),
  batedor: actorClasse('batedor', 'Hunter'),
  cacador: actorClasse('cacador', 'CamouflageGreen'),
  menestrel: actorClasse('menestrel', 'Noble'),
  'patrulheiro-estelar': actorClasse('patrulheiro-estelar', 'CamouflageRed'),
  'bardo-da-aurora': actorClasse('bardo-da-aurora', 'EggGirl'),
  trapaceiro: actorClasse('trapaceiro', 'NinjaDark'),
  sombra: actorClasse('sombra', 'NinjaMasked'),
  saqueador: actorClasse('saqueador', 'NinjaGray'),
  'lamina-do-eclipse': actorClasse('lamina-do-eclipse', 'NinjaBlue2'),
  'barao-das-sombras': actorClasse('barao-das-sombras', 'NinjaRed2'),
  clerigo: actorClasse('clerigo', 'Princess'),
  sacerdote: actorClasse('sacerdote', 'OldWoman'),
  monge: actorClasse('monge', 'Monk'),
  'arauto-da-luz': actorClasse('arauto-da-luz', 'Woman'),
  'asceta-celeste': actorClasse('asceta-celeste', 'Monk2'),
  mercador: actorClasse('mercador', 'Inspector'),
  ferreiro: actorClasse('ferreiro', 'Villager'),
  alquimista: actorClasse('alquimista', 'Shaman'),
  'mestre-forjador': actorClasse('mestre-forjador', 'Sultan'),
  'grande-transmutador': actorClasse('grande-transmutador', 'ShamanLion'),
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
  'capa-brejo': {
    id: 'capa-brejo',
    nomePack: 'KappaGreen',
    sheet: `${BASE_NINJA}/Actor/Monster/KappaGreen/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/KappaGreen/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'lagarto-ambar': {
    id: 'lagarto-ambar',
    nomePack: 'Reptile2',
    sheet: `${BASE_NINJA}/Actor/Monster/Reptile2/Reptile2.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Reptile2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'serpente-duna': {
    id: 'serpente-duna',
    nomePack: 'Snake3',
    sheet: `${BASE_NINJA}/Actor/Monster/Snake3/Snake3.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Snake3/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'toupeira-areia': {
    id: 'toupeira-areia',
    nomePack: 'Mole2',
    sheet: `${BASE_NINJA}/Actor/Monster/Mole2/Mole2.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Mole2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-ciclope-dunas': {
    id: 'chefe-ciclope-dunas',
    nomePack: 'DemonCyclop',
    sheet: `${BASE_NINJA}/Actor/Boss/DemonCyclop/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/DemonCyclop/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'coruja-cristal': {
    id: 'coruja-cristal',
    nomePack: 'Owl2',
    sheet: `${BASE_NINJA}/Actor/Monster/Owl2/Owl2.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Owl2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'cranio-errante': {
    id: 'cranio-errante',
    nomePack: 'Skull',
    sheet: `${BASE_NINJA}/Actor/Monster/Skull/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Skull/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'cranio-espectral': {
    id: 'cranio-espectral',
    nomePack: 'SkullBlue',
    sheet: `${BASE_NINJA}/Actor/Monster/SkullBlue/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/SkullBlue/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'alma-catacumba': {
    id: 'alma-catacumba',
    nomePack: 'Spirit2',
    sheet: `${BASE_NINJA}/Actor/Monster/Spirit2/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Spirit2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-espirito-catacumbas': {
    id: 'chefe-espirito-catacumbas',
    nomePack: 'GiantSpirit',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantSpirit/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantSpirit/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'aranha-brasa': {
    id: 'aranha-brasa',
    nomePack: 'SpiderRed',
    sheet: `${BASE_NINJA}/Actor/Monster/SpiderRed/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/SpiderRed/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'draco-aurora': {
    id: 'draco-aurora',
    nomePack: 'DragonYellow',
    sheet: `${BASE_NINJA}/Actor/Monster/DragonYellow/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/DragonYellow/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'polvo-mares': {
    id: 'polvo-mares',
    nomePack: 'Octopus',
    sheet: `${BASE_NINJA}/Actor/Monster/Octopus/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Octopus/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'peixe-espada': {
    id: 'peixe-espada',
    nomePack: 'Fish',
    sheet: `${BASE_NINJA}/Actor/Monster/Fish/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Fish/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'molusco-coral': {
    id: 'molusco-coral',
    nomePack: 'Mollusc',
    sheet: `${BASE_NINJA}/Actor/Monster/Mollusc/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Mollusc/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-lula-rubra': {
    id: 'chefe-lula-rubra',
    nomePack: 'SquidRed',
    sheet: `${BASE_NINJA}/Actor/Boss/SquidRed/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/SquidRed/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'bambu-vivo': {
    id: 'bambu-vivo',
    nomePack: 'Bamboo',
    sheet: `${BASE_NINJA}/Actor/Monster/Bamboo/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Bamboo/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'panda-bambu': {
    id: 'panda-bambu',
    nomePack: 'Panda',
    sheet: `${BASE_NINJA}/Actor/Monster/Panda/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Panda/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'guaxinim-bambu': {
    id: 'guaxinim-bambu',
    nomePack: 'Racoon',
    sheet: `${BASE_NINJA}/Actor/Monster/Racoon/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Racoon/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-bambu-gigante': {
    id: 'chefe-bambu-gigante',
    nomePack: 'GiantBamboo',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantBamboo/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantBamboo/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'cranio-gelido': {
    id: 'cranio-gelido',
    nomePack: 'SkullBlue',
    sheet: `${BASE_NINJA}/Actor/Monster/SkullBlue/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/SkullBlue/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'espirito-glacial': {
    id: 'espirito-glacial',
    nomePack: 'Spirit',
    sheet: `${BASE_NINJA}/Actor/Monster/Spirit/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Spirit/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'olho-gelo': {
    id: 'olho-gelo',
    nomePack: 'Eye2',
    sheet: `${BASE_NINJA}/Actor/Monster/Eye2/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Eye2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-samurai-gelido': {
    id: 'chefe-samurai-gelido',
    nomePack: 'GiantBlueSamurai',
    sheet: `${BASE_NINJA}/Actor/Boss/GiantBlueSamurai/Idle.png`,
    faceset: `${BASE_NINJA}/Actor/Boss/GiantBlueSamurai/Faceset.png`,
    linhasWalk: 1,
    temAtaque: false,
  },
  'dragao-fogo': {
    id: 'dragao-fogo',
    nomePack: 'Dragon',
    sheet: `${BASE_NINJA}/Actor/Monster/Dragon/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Dragon/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'dragao-dourado': {
    id: 'dragao-dourado',
    nomePack: 'DragonYellow',
    sheet: `${BASE_NINJA}/Actor/Monster/DragonYellow/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/DragonYellow/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chama-draconica': {
    id: 'chama-draconica',
    nomePack: 'Flam2',
    sheet: `${BASE_NINJA}/Actor/Monster/Flam2/SpriteSheet.png`,
    faceset: `${BASE_NINJA}/Actor/Monster/Flam2/Faceset.png`,
    linhasWalk: 4,
    temAtaque: false,
  },
  'chefe-dragao-verde': {
    id: 'chefe-dragao-verde',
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
    tileDetalheX: 64,
    tileDetalheY: 64,
    filtroEscuro: 'rgba(13, 11, 18, 0.22)',
    props: [
      { x: 0, y: 176, w: 16, h: 16, peso: 6 }, // flor 1
      { x: 16, y: 176, w: 16, h: 16, peso: 6 }, // flor 2
      { x: 0, y: 160, w: 16, h: 16, peso: 5 }, // arbusto
      { x: 96, y: 128, w: 32, h: 32, peso: 3 }, // arvore pequena
      { x: 0, y: 0, w: 32, h: 32, peso: 2 }, // arvore redonda
      { x: 64, y: 32, w: 64, h: 48, peso: 1 }, // arvore tripla
    ],
  },
  'bosque-nebuloso': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetField.png`,
    tileChaoX: 16,
    tileChaoY: 112,
    filtroEscuro: 'rgba(13, 11, 18, 0.34)',
    props: [
      { x: 32, y: 160, w: 16, h: 16, peso: 5 }, // arbusto escuro
      { x: 32, y: 0, w: 32, h: 32, peso: 3 }, // pinheiro
      { x: 0, y: 32, w: 64, h: 48, peso: 1 }, // pinheiro triplo
      { x: 64, y: 0, w: 32, h: 32, peso: 2 }, // arvore seca
      { x: 0, y: 128, w: 32, h: 32, peso: 2 }, // toco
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
      { x: 128, y: 208, w: 16, h: 16, peso: 5 }, // pedra
      { x: 64, y: 0, w: 32, h: 32, peso: 2 }, // arvore seca
      { x: 0, y: 80, w: 64, h: 48, peso: 1 }, // arvores secas grandes
      { x: 0, y: 128, w: 32, h: 32, peso: 2 }, // toco
    ],
  },
  'desfiladeiro-da-bruma': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetRelief.png`,
    tileChaoX: 32,
    tileChaoY: 16,
    tileDetalheX: 16,
    tileDetalheY: 64,
    filtroEscuro: 'rgba(28, 42, 72, 0.36)',
    props: [
      {
        x: 64,
        y: 0,
        w: 16,
        h: 16,
        peso: 4,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetReliefDetail.png`,
      },
      {
        x: 0,
        y: 16,
        w: 16,
        h: 16,
        peso: 4,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetReliefDetail.png`,
      },
      {
        x: 80,
        y: 16,
        w: 16,
        h: 32,
        peso: 2,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetReliefDetail.png`,
      },
      {
        x: 0,
        y: 0,
        w: 16,
        h: 16,
        peso: 5,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetReliefDetail.png`,
      },
    ],
  },
  'pantano-de-cinza': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetField.png`,
    tileChaoX: 16,
    tileChaoY: 112,
    tilesetDetalhe: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWater.png`,
    tileDetalheX: 16,
    tileDetalheY: 112,
    filtroEscuro: 'rgba(22, 54, 34, 0.42)',
    props: [
      {
        x: 16,
        y: 112,
        w: 16,
        h: 16,
        peso: 4,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWater.png`,
      },
      {
        x: 224,
        y: 128,
        w: 16,
        h: 16,
        peso: 4,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWater.png`,
      },
      { x: 32, y: 160, w: 16, h: 16, peso: 5 },
      { x: 64, y: 0, w: 32, h: 32, peso: 2 },
      { x: 0, y: 128, w: 32, h: 32, peso: 2 },
    ],
  },
  'cidadela-de-vidro': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTemple.png`,
    tileChaoX: 32,
    tileChaoY: 80,
    tileDetalheX: 128,
    tileDetalheY: 16,
    filtroEscuro: 'rgba(68, 38, 92, 0.36)',
    props: [
      {
        x: 288,
        y: 64,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTowers.png`,
      },
      {
        x: 320,
        y: 64,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTowers.png`,
      },
      {
        x: 0,
        y: 0,
        w: 16,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTemple.png`,
      },
      {
        x: 16,
        y: 192,
        w: 32,
        h: 48,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTemple.png`,
      },
    ],
  },
  'forja-vulcanica': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetVolcano.png`,
    tileChaoX: 32,
    tileChaoY: 16,
    tileDetalheX: 224,
    tileDetalheY: 32,
    filtroEscuro: 'rgba(96, 22, 14, 0.38)',
    particulas: 'brasas',
    props: [
      {
        x: 32,
        y: 80,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetVolcano.png`,
      },
      {
        x: 32,
        y: 64,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetVolcano.png`,
      },
      {
        x: 80,
        y: 80,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetVolcano.png`,
      },
      {
        x: 128,
        y: 80,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetVolcano.png`,
      },
    ],
  },
  'pico-estelar': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetFloorB.png`,
    tileChaoX: 112,
    tileChaoY: 16,
    tileDetalheX: 0,
    tileDetalheY: 112,
    filtroEscuro: 'rgba(18, 28, 66, 0.44)',
    particulas: 'estrelas',
    props: [
      {
        x: 256,
        y: 192,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWorldMap.png`,
      },
      {
        x: 400,
        y: 224,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWorldMap.png`,
      },
      {
        x: 320,
        y: 192,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWorldMap.png`,
      },
    ],
  },
  'dunas-de-ambar': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWorldMap.png`,
    tileChaoX: 16,
    tileChaoY: 160,
    tilesetDetalhe: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDesert.png`,
    tileDetalheX: 256,
    tileDetalheY: 176,
    filtroEscuro: 'rgba(128, 78, 18, 0.30)',
    props: [
      {
        x: 160,
        y: 64,
        w: 32,
        h: 32,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDesert.png`,
      },
      {
        x: 128,
        y: 144,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDesert.png`,
      },
      {
        x: 256,
        y: 176,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDesert.png`,
      },
    ],
  },
  'catacumbas-esquecidas': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetFloor.png`,
    tileChaoX: 192,
    tileChaoY: 240,
    tilesetDetalhe: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDungeon.png`,
    tileDetalheX: 48,
    tileDetalheY: 32,
    filtroEscuro: 'rgba(38, 18, 56, 0.52)',
    props: [
      {
        x: 32,
        y: 32,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDungeon.png`,
      },
      {
        x: 112,
        y: 48,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDungeon.png`,
      },
      {
        x: 128,
        y: 48,
        w: 16,
        h: 16,
        tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDungeon.png`,
      },
    ],
  },
  'ilha-das-mares': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetDesert.png`,
    tileChaoX: 16,
    tileChaoY: 64,
    tileDetalheX: 64,
    tileDetalheY: 64,
    filtroEscuro: 'rgba(18, 42, 68, 0.25)',
    props: [
      { x: 0, y: 128, w: 32, h: 32, tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetNature.png` },
      { x: 96, y: 0, w: 16, h: 16, tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetWater.png` },
    ],
  },
  'floresta-de-bambu': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetField.png`,
    tileChaoX: 16,
    tileChaoY: 64,
    tileDetalheX: 64,
    tileDetalheY: 64,
    filtroEscuro: 'rgba(14, 34, 22, 0.26)',
    props: [
      { x: 32, y: 0, w: 32, h: 32, tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetNature.png` },
      { x: 96, y: 128, w: 32, h: 32, tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetNature.png` },
    ],
  },
  'tundra-gelida': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetFloorB.png`,
    tileChaoX: 16,
    tileChaoY: 64,
    tileDetalheX: 64,
    tileDetalheY: 64,
    filtroEscuro: 'rgba(22, 42, 72, 0.26)',
    props: [
      { x: 64, y: 0, w: 32, h: 32, tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetNature.png` },
    ],
  },
  'trono-do-dragao': {
    tilesetChao: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTemple.png`,
    tileChaoX: 16,
    tileChaoY: 64,
    tileDetalheX: 64,
    tileDetalheY: 64,
    filtroEscuro: 'rgba(64, 14, 18, 0.34)',
    props: [
      { x: 0, y: 112, w: 16, h: 32, tileset: `${BASE_NINJA}/Backgrounds/Tilesets/TilesetTemple.png` },
    ],
  },
};

export type TipoFxNinja =
  | 'slash'
  | 'magic'
  | 'smoke'
  | 'explosion'
  | 'flam'
  | 'ice'
  | 'thunder'
  | 'water'
  | 'rockSpike'
  | 'plant';

export const ARTE_FX = {
  slash: `${BASE_NINJA}/FX/Slash/SpriteSheetSlash01.png`,
  magic: `${BASE_NINJA}/FX/Magic/Circle/SpriteSheetSpark.png`,
  smoke: `${BASE_NINJA}/FX/Smoke/Smoke/SpriteSheet.png`,
  explosion: `${BASE_NINJA}/FX/Elemental/Explosion/SpriteSheet.png`,
  flam: `${BASE_NINJA}/FX/Elemental/Flam/SpriteSheet.png`,
  ice: `${BASE_NINJA}/FX/Elemental/Ice/SpriteSheet.png`,
  thunder: `${BASE_NINJA}/FX/Elemental/Thunder/SpriteSheet.png`,
  water: `${BASE_NINJA}/FX/Elemental/Water/SpriteSheet.png`,
  rockSpike: `${BASE_NINJA}/FX/Elemental/RockSpike/SpriteSheet.png`,
  plant: `${BASE_NINJA}/FX/Elemental/Plant/SpriteSheet.png`,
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

export function obterArteClasse(
  classe: ClasseId,
  visualAprendizId?: string
): ArteAtorNinja {
  if (
    (classe === 'aprendiz' || classe === 'aprendiz-celeste') &&
    visualAprendizId &&
    VISUAIS_APRENDIZ.some((v) => v.id === visualAprendizId)
  ) {
    return actorClasse(classe, visualAprendizId);
  }
  return ARTE_CLASSES[resolverIdClasseNinja(classe)] ?? ARTE_CLASSES.aprendiz;
}

export function obterArteMonstro(monstroId: string): ArteAtorNinja {
  return ARTE_MONSTROS[monstroId] ?? ARTE_MONSTROS.gelinho;
}
