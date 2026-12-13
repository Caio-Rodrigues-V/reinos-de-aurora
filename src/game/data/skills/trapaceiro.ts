import { s, type SkillDef } from './types';

export const SKILLS_TRAPACEIRO: SkillDef[] = [
  s('trapaceiro', 'maos-leves', 'Mãos Leves', 'passiva', 'neutro', 10, 0, 0, '1% por nível de roubar um drop extra ao golpear.', { col: 0, lin: 0 }),
  s('trapaceiro', 'golpe-duplo', 'Golpe Duplo', 'passiva', 'neutro', 10, 0, 0, '5% por nível de atacar 2 vezes com adaga.', { col: 2, lin: 0 }),
  s('trapaceiro', 'golpe-furtivo', 'Golpe Furtivo', 'ativa', 'neutro', 10, 8, 2, 'Dano de 130% +15% por nível, sempre acerta.', { col: 4, lin: 0 }),
  s('trapaceiro', 'lamina-envenenada', 'Lâmina Envenenada', 'buff', 'veneno', 5, 12, 60, 'Ataques viram veneno e causam 2% +1% do HP do alvo por nível em 5s.', { col: 6, lin: 0 }, [{ id: 'golpe-furtivo', nivel: 3 }]),
  s('trapaceiro', 'esquiva-agil', 'Esquiva Ágil', 'passiva', 'neutro', 10, 0, 0, '+3 esquiva por nível.', { col: 1, lin: 2 }),
  s('trapaceiro', 'sumir-nas-sombras', 'Sumir nas Sombras', 'buff', 'sombra', 5, 15, 20, 'Fica oculto por 2s +1s por nível. Monstros perdem o alvo.', { col: 3, lin: 2 }, [{ id: 'esquiva-agil', nivel: 5 }]),

  s('sombra', 'execucao', 'Execução', 'ativa', 'sombra', 10, 30, 6, '300% +40% por nível. Dobra contra alvos com menos de 30% de HP.', { col: 1, lin: 1 }),
  s('sombra', 'laminas-gemeas', 'Lâminas Gêmeas', 'passiva', 'neutro', 5, 0, 0, 'Permite adaga na mão esquerda com 50% +10% por nível de dano.', { col: 3, lin: 1 }),
  s('sombra', 'manto-da-noite', 'Manto da Noite', 'passiva', 'sombra', 10, 0, 0, '+1 crítico por nível. Críticos ignoram 2% de DEF por nível.', { col: 5, lin: 1 }),

  s('saqueador', 'roubo-de-coroas', 'Roubo de Coroas', 'ativa', 'neutro', 10, 10, 0, 'Ataque que rouba Coroas: 1 x nível do monstro x nível da skill.', { col: 1, lin: 1 }),
  s('saqueador', 'despojar', 'Despojar', 'ativa', 'neutro', 5, 15, 5, 'Remove a armadura do alvo: -10% DEF por nível por 15s.', { col: 3, lin: 1 }),
  s('saqueador', 'bolsos-fundos', 'Bolsos Fundos', 'passiva', 'neutro', 10, 0, 0, '+2% chance de drop por nível.', { col: 5, lin: 1 }),

  s('lamina-do-eclipse', 'eclipse-total', 'Eclipse Total', 'ativa', 'sombra', 5, 80, 15, '12 cortes de 150% +30% por nível, todos críticos.', { col: 3, lin: 1 }),
  s('barao-das-sombras', 'golpe-do-seculo', 'Golpe do Século', 'ativa', 'sombra', 5, 50, 60, 'Garante um drop raro do alvo com 10% +5% por nível de chance.', { col: 3, lin: 1 }),
];
