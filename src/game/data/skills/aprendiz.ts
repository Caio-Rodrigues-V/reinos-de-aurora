import { s, type SkillDef } from './types';

export const SKILLS_APRENDIZ: SkillDef[] = [
  s('aprendiz', 'golpe-decidido', 'Golpe Decidido', 'ativa', 'neutro', 5, 3, 0, 'Dano de 120% +10% por nível.', { col: 1, lin: 1 }),
  s('aprendiz', 'curativo-improvisado', 'Curativo Improvisado', 'cura', 'neutro', 5, 3, 4, 'Cura 8 +4 HP por nível.', { col: 3, lin: 1 }),
  s('aprendiz', 'folego-de-viajante', 'Fôlego de Viajante', 'passiva', 'neutro', 5, 0, 0, '+2% HP máx. e +1 regeneração de HP por nível.', { col: 5, lin: 1 }),
];
