export type NpcCidadeId =
  | 'loja'
  | 'ferreiro'
  | 'selos'
  | 'torre'
  | 'masmorras'
  | 'classes'
  | 'armazem'
  | 'mentor-espadachim'
  | 'mentor-arcanista'
  | 'mentor-batedor'
  | 'mentor-trapaceiro'
  | 'mentor-clerigo'
  | 'mentor-mercador';

export interface NpcCidade {
  id: NpcCidadeId;
  nome: string;
  titulo: string;
  fala: string;
  x: number;
  y: number;
  sheet: string;
  faceset: string;
  sprite?: string;
}

const BASE_CHAR = '/assets/ninja/Actor/Character';
const BASE_NPC = '/assets/npcs';

export const NPCS_CIDADE: NpcCidade[] = [
  {
    id: 'loja',
    nome: 'Mercador Bruno',
    titulo: 'Loja',
    fala: 'Bem-vindo! Poções fresquinhas e equipamentos para sua jornada.',
    x: 200,
    y: 238,
    sheet: `${BASE_CHAR}/EggBoy/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/EggBoy/Faceset.png`,
    sprite: `${BASE_NPC}/npc-mercador-bruno.png`,
  },
  {
    id: 'ferreiro',
    nome: 'Ferreiro Kael',
    titulo: 'Forja & Encanto',
    fala: 'Traga minérios e pedras de encanto — eu deixo sua arma afiada!',
    x: 375,
    y: 233,
    sheet: `${BASE_CHAR}/Knight/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Knight/Faceset.png`,
    sprite: `${BASE_NPC}/npc-ferreiro-kael.png`,
  },
  {
    id: 'selos',
    nome: 'Mestre de Caça',
    titulo: 'Selos & Contratos',
    fala: 'Troque seus Selos de Caça por pergaminhos e suprimentos raros.',
    x: 250,
    y: 513,
    sheet: `${BASE_CHAR}/Hunter/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Hunter/Faceset.png`,
    sprite: `${BASE_NPC}/npc-mestre-de-caca.png`,
  },
  {
    id: 'torre',
    nome: 'Guardiã da Torre',
    titulo: 'Torre Infinita',
    fala: 'Quantos andares da Torre Infinita você consegue conquistar hoje?',
    x: 650,
    y: 243,
    sheet: `${BASE_CHAR}/KnightGold/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/KnightGold/Faceset.png`,
    sprite: `${BASE_NPC}/npc-guardia-da-torre.png`,
  },
  {
    id: 'classes',
    nome: 'Mestre de Classes',
    titulo: 'Provas & Skills',
    fala: 'Pronto para evoluir ou reorganizar suas habilidades?',
    x: 770,
    y: 513,
    sheet: `${BASE_CHAR}/FighterWhite/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/FighterWhite/Faceset.png`,
    sprite: `${BASE_NPC}/npc-mestre-de-classes.png`,
  },
  {
    id: 'armazem',
    nome: 'Guarda-Volumes',
    titulo: 'Armazém',
    fala: 'Seus tesouros ficam seguros comigo enquanto você explora Aurora.',
    x: 825,
    y: 238,
    sheet: `${BASE_CHAR}/Inspector/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Inspector/Faceset.png`,
    sprite: `${BASE_NPC}/npc-guarda-volumes.png`,
  },
  {
    id: 'masmorras',
    nome: 'Guardião das Masmorras',
    titulo: 'Masmorras de Farm',
    fala: 'Explore as 5 masmorras de farm em 3 salas e conquiste baús de nota S!',
    x: 512,
    y: 215,
    sheet: `${BASE_CHAR}/Samurai/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Samurai/Faceset.png`,
    sprite: `${BASE_NPC}/npc-guardiao-das-masmorras.png`,
  },
  {
    id: 'mentor-espadachim',
    nome: 'Comandante Valerius',
    titulo: 'Mentor Espadachim',
    fala: 'A lâmina firme protege os inocentes e abre caminho na linha de frente.',
    x: 410,
    y: 282,
    sheet: `${BASE_CHAR}/RedGladiator/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/RedGladiator/Faceset.png`,
    sprite: `${BASE_NPC}/npc-comandante-valerius.png`,
  },
  {
    id: 'mentor-arcanista',
    nome: 'Arquimaga Lyra',
    titulo: 'Mentora Arcanista',
    fala: 'Os elementos respondem a quem estuda com paciência e foco.',
    x: 410,
    y: 365,
    sheet: `${BASE_CHAR}/SorcererBlack/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/SorcererBlack/Faceset.png`,
    sprite: `${BASE_NPC}/npc-arquimaga-lyra.png`,
  },
  {
    id: 'mentor-batedor',
    nome: 'Patrulheiro Kaelen',
    titulo: 'Mentor Batedor',
    fala: 'Cada flecha conta quando você lê o vento antes do disparo.',
    x: 614,
    y: 282,
    sheet: `${BASE_CHAR}/NinjaLeaf/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/NinjaLeaf/Faceset.png`,
    sprite: `${BASE_NPC}/npc-patrulheiro-kaelen.png`,
  },
  {
    id: 'mentor-trapaceiro',
    nome: 'Sombra Vesper',
    titulo: 'Mentor Trapaceiro',
    fala: 'Velocidade e precisão encerram o combate antes do inimigo reagir.',
    x: 614,
    y: 365,
    sheet: `${BASE_CHAR}/NinjaMasked/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/NinjaMasked/Faceset.png`,
    sprite: `${BASE_NPC}/npc-sombra-vesper.png`,
  },
  {
    id: 'mentor-clerigo',
    nome: 'Sacerdote Alden',
    titulo: 'Mentor Clérigo',
    fala: 'A luz da Aurora sustenta o grupo até nas noites mais longas.',
    x: 452,
    y: 418,
    sheet: `${BASE_CHAR}/Monk2/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Monk2/Faceset.png`,
    sprite: `${BASE_NPC}/npc-sacerdote-alden.png`,
  },
  {
    id: 'mentor-mercador',
    nome: 'Conselheiro Aurelius',
    titulo: 'Mentor Mercador',
    fala: 'Quem domina as rotas e a forja nunca fica sem recursos.',
    x: 572,
    y: 418,
    sheet: `${BASE_CHAR}/Noble/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Noble/Faceset.png`,
    sprite: `${BASE_NPC}/npc-conselheiro-aurelius.png`,
  },
];

export interface PredioCidade {
  id: string;
  nome: string;
  imagem: string;
  /** Centro horizontal (x) e base inferior (y) no mundo 1024x640 */
  x: number;
  y: number;
  w: number;
  h: number;
  colisaoH: number;
}

export const PREDIOS_CIDADE: PredioCidade[] = [
  { id: 'loja', nome: 'Loja', imagem: '/assets/cidade/predio-loja.png', x: 200, y: 220, w: 136, h: 102, colisaoH: 52 },
  { id: 'ferreiro', nome: 'Ferreiro', imagem: '/assets/cidade/predio-ferreiro.png', x: 375, y: 215, w: 120, h: 120, colisaoH: 54 },
  { id: 'torre', nome: 'Torre Infinita', imagem: '/assets/cidade/predio-torre.png', x: 650, y: 225, w: 112, h: 149, colisaoH: 60 },
  { id: 'guarda-volumes', nome: 'Guarda-Volumes', imagem: '/assets/cidade/predio-guarda-volumes.png', x: 825, y: 220, w: 116, h: 116, colisaoH: 52 },
  { id: 'mestre-caca', nome: 'Mestre de Caça', imagem: '/assets/cidade/predio-mestre-caca.png', x: 250, y: 495, w: 136, h: 102, colisaoH: 52 },
  { id: 'mestre-classes', nome: 'Mestre de Classes', imagem: '/assets/cidade/predio-mestre-classes.png', x: 770, y: 495, w: 136, h: 102, colisaoH: 52 },
  { id: 'fonte-central', nome: 'Fonte Central', imagem: '/assets/cidade/fonte-central.png', x: 512, y: 342, w: 76, h: 76, colisaoH: 34 },
];

export interface ObstaculoCidade {
  nome: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const OBSTACULOS_CIDADE: ObstaculoCidade[] = PREDIOS_CIDADE.map((p) => ({
  nome: p.nome,
  x: Math.round(p.x - p.w / 2),
  y: Math.round(p.y - p.colisaoH),
  w: p.w,
  h: p.colisaoH,
}));

export function celulaBloqueadaNaCidade(celX: number, celY: number): boolean {
  const px = celX * 16 + 8;
  const py = celY * 16 + 8;
  return OBSTACULOS_CIDADE.some(
    (o) => px >= o.x && px < o.x + o.w && py >= o.y && py < o.y + o.h
  );
}
