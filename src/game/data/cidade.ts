export type NpcCidadeId =
  | 'loja'
  | 'ferreiro'
  | 'selos'
  | 'torre'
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
    x: 444,
    y: 268,
    sheet: `${BASE_CHAR}/EggBoy/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/EggBoy/Faceset.png`,
  },
  {
    id: 'ferreiro',
    nome: 'Ferreiro Kael',
    titulo: 'Forja & Encanto',
    fala: 'Traga minérios e pedras de encanto — eu deixo sua arma afiada!',
    x: 580,
    y: 268,
    sheet: `${BASE_CHAR}/Knight/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Knight/Faceset.png`,
  },
  {
    id: 'selos',
    nome: 'Mestre de Caça',
    titulo: 'Selos & Contratos',
    fala: 'Troque seus Selos de Caça por pergaminhos e suprimentos raros.',
    x: 432,
    y: 316,
    sheet: `${BASE_CHAR}/Hunter/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Hunter/Faceset.png`,
  },
  {
    id: 'torre',
    nome: 'Guardiã da Torre',
    titulo: 'Torre Infinita',
    fala: 'Quantos andares da Torre Infinita você consegue conquistar hoje?',
    x: 592,
    y: 316,
    sheet: `${BASE_CHAR}/KnightGold/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/KnightGold/Faceset.png`,
  },
  {
    id: 'classes',
    nome: 'Mestre de Classes',
    titulo: 'Provas & Skills',
    fala: 'Pronto para evoluir ou reorganizar suas habilidades?',
    x: 460,
    y: 360,
    sheet: `${BASE_CHAR}/FighterWhite/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/FighterWhite/Faceset.png`,
  },
  {
    id: 'armazem',
    nome: 'Guarda-Volumes',
    titulo: 'Armazém',
    fala: 'Seus tesouros ficam seguros comigo enquanto você explora Aurora.',
    x: 564,
    y: 360,
    sheet: `${BASE_CHAR}/Inspector/SpriteSheet.png`,
    faceset: `${BASE_CHAR}/Inspector/Faceset.png`,
  },
];
