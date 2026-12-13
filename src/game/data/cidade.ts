export type NpcCidadeId =
  | 'loja'
  | 'ferreiro'
  | 'selos'
  | 'torre'
  | 'masmorras'
  | 'classes'
  | 'armazem';

export interface NpcCidade {
  id: NpcCidadeId;
  nome: string;
  titulo: string;
  fala: string;
  x: number;
  y: number;
  sheet: string;
  faceset: string;
}

const BASE_CHAR = '/assets/ninja/Actor/Character';

export const NPCS_CIDADE: NpcCidade[] = [
  {
    id: 'loja',
    nome: 'Mercador Bruno',
    titulo: 'Loja',
    fala: 'Bem-vindo! Poções fresquinhas e equipamentos para sua jornada.',
    x: 400,
    y: 260,
    sheet: `${BASE_CHAR}/EggBoy/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/EggBoy/Faceset.png`,
  },
  {
    id: 'ferreiro',
    nome: 'Ferreiro Kael',
    titulo: 'Forja & Encanto',
    fala: 'Traga minérios e pedras de encanto — eu deixo sua arma afiada!',
    x: 620,
    y: 260,
    sheet: `${BASE_CHAR}/Knight/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Knight/Faceset.png`,
  },
  {
    id: 'selos',
    nome: 'Mestre de Caça',
    titulo: 'Selos & Contratos',
    fala: 'Troque seus Selos de Caça por pergaminhos e suprimentos raros.',
    x: 400,
    y: 382,
    sheet: `${BASE_CHAR}/Hunter/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Hunter/Faceset.png`,
  },
  {
    id: 'torre',
    nome: 'Guardiã da Torre',
    titulo: 'Torre Infinita',
    fala: 'Quantos andares da Torre Infinita você consegue conquistar hoje?',
    x: 512,
    y: 260,
    sheet: `${BASE_CHAR}/KnightGold/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/KnightGold/Faceset.png`,
  },
  {
    id: 'classes',
    nome: 'Mestre de Classes',
    titulo: 'Provas & Skills',
    fala: 'Pronto para evoluir ou reorganizar suas habilidades?',
    x: 512,
    y: 382,
    sheet: `${BASE_CHAR}/FighterWhite/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/FighterWhite/Faceset.png`,
  },
  {
    id: 'armazem',
    nome: 'Guarda-Volumes',
    titulo: 'Armazém',
    fala: 'Seus tesouros ficam seguros comigo enquanto você explora Aurora.',
    x: 620,
    y: 382,
    sheet: `${BASE_CHAR}/Inspector/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Inspector/Faceset.png`,
  },
  {
    id: 'masmorras',
    nome: 'Guardião das Masmorras',
    titulo: 'Masmorras de Farm',
    fala: 'Explore as 5 masmorras de farm em 3 salas e conquiste baús de nota S!',
    x: 456,
    y: 260,
    sheet: `${BASE_CHAR}/Samurai/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Samurai/Faceset.png`,
  },
];

export interface ObstaculoCidade {
  nome: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const OBSTACULOS_CIDADE: ObstaculoCidade[] = [
  { nome: 'Loja', x: 368, y: 204, w: 64, h: 48 },
  { nome: 'Torre Infinita', x: 488, y: 188, w: 48, h: 64 },
  { nome: 'Ferreiro', x: 596, y: 204, w: 48, h: 48 },
  { nome: 'Mestre de Caça', x: 368, y: 326, w: 64, h: 48 },
  { nome: 'Mestre de Classes', x: 480, y: 326, w: 64, h: 48 },
  { nome: 'Guarda-Volumes', x: 596, y: 326, w: 48, h: 48 },
  { nome: 'Fonte Central', x: 494, y: 282, w: 36, h: 36 },
];

export function celulaBloqueadaNaCidade(celX: number, celY: number): boolean {
  const px = celX * 16 + 8;
  const py = celY * 16 + 8;
  return OBSTACULOS_CIDADE.some(
    (o) => px >= o.x && px < o.x + o.w && py >= o.y && py < o.y + o.h
  );
}
