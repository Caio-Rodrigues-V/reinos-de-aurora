import { s, type SkillDef } from './types';

export const SKILLS_ARCANISTA: SkillDef[] = [
  s('arcanista', 'seta-de-brasa', 'Seta de Brasa', 'ativa', 'fogo', 10, 6, 0, '1 projétil por nível, cada um com 100% de ATQ mágico.', { col: 0, lin: 0 }),
  s('arcanista', 'chuva-de-brasas', 'Chuva de Brasas', 'area', 'fogo', 10, 25, 5, 'Área 5x5: 3 ondas de 80% +10% de ATQ mágico por nível.', { col: 2, lin: 0 }, [{ id: 'seta-de-brasa', nivel: 5 }]),
  s('arcanista', 'lanca-de-gelo', 'Lança de Gelo', 'ativa', 'agua', 10, 8, 0, '160% +10% de ATQ mágico por nível. 3% por nível de congelar por 3s.', { col: 4, lin: 0 }),
  s('arcanista', 'estaca-de-terra', 'Estaca de Terra', 'ativa', 'terra', 10, 8, 0, '3 golpes de 60% +8% de ATQ mágico por nível. Chance de atordoar.', { col: 0, lin: 2 }),
  s('arcanista', 'raio-curto', 'Raio Curto', 'ativa', 'vento', 10, 9, 0, '1 golpe por 2 níveis, cada um com 90% de ATQ mágico.', { col: 2, lin: 2 }),
  s('arcanista', 'mente-serena', 'Mente Serena', 'passiva', 'neutro', 10, 0, 0, '+3 regeneração de SP a cada 10s por nível.', { col: 4, lin: 2 }),
  s('arcanista', 'escudo-arcano', 'Escudo Arcano', 'buff', 'neutro', 5, 20, 30, 'Absorve dano igual a 40% +10% do ATQ mágico por nível. Dura 30s.', { col: 6, lin: 2 }, [{ id: 'mente-serena', nivel: 3 }]),

  s('elementalista', 'tempestade-ignea', 'Tempestade Ígnea', 'area', 'fogo', 10, 40, 6, 'Área 5x5: 5 ondas de 90% +12% de ATQ mágico por nível.', { col: 1, lin: 1 }),
  s('elementalista', 'nevasca', 'Nevasca', 'area', 'agua', 10, 45, 8, 'Área 7x7: 4 ondas de 100% por nível de ATQ mágico. Congela.', { col: 3, lin: 1 }),
  s('elementalista', 'afinidade-elemental', 'Afinidade Elemental', 'passiva', 'neutro', 10, 0, 0, '+3% por nível de dano com fogo, água, terra e vento.', { col: 5, lin: 1 }),

  s('sabio', 'conjuracao-rapida', 'Conjuração Rápida', 'buff', 'neutro', 10, 30, 60, 'Magias saem 4% por nível mais rápido por 60s.', { col: 1, lin: 1 }),
  s('sabio', 'campo-elemental', 'Campo Elemental', 'area', 'neutro', 5, 40, 30, 'Marca o chão 5x5 com um elemento: +10% por nível de dano desse elemento ali.', { col: 3, lin: 1 }),
  s('sabio', 'dissipar', 'Dissipar', 'ativa', 'neutro', 5, 20, 5, 'Remove 1 buff por nível do alvo e causa 150% de ATQ mágico.', { col: 5, lin: 1 }),

  s('arquimago-prismatico', 'cometa-prismatico', 'Cometa Prismático', 'area', 'neutro', 5, 120, 30, 'Área 9x9 que usa o elemento mais forte contra o alvo: 1000% +300% por nível.', { col: 3, lin: 1 }),
  s('oraculo-arcano', 'reescrever-o-campo', 'Reescrever o Campo', 'area', 'neutro', 5, 90, 60, 'Por 20s, toda magia do grupo no campo sai sem custo de SP.', { col: 3, lin: 1 }),
];
