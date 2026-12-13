import { s, type SkillDef } from './types';

export const SKILLS_MERCADOR: SkillDef[] = [
  s('mercador', 'pechincha', 'Pechincha', 'passiva', 'neutro', 10, 0, 0, 'Compra na loja 2% mais barato por nível.', { col: 0, lin: 0 }),
  s('mercador', 'labia', 'Lábia', 'passiva', 'neutro', 10, 0, 0, 'Vende na loja 2% mais caro por nível.', { col: 2, lin: 0 }),
  s('mercador', 'mochila-reforcada', 'Mochila Reforçada', 'passiva', 'neutro', 10, 0, 0, '+200 de peso máximo por nível.', { col: 0, lin: 2 }),
  s('mercador', 'carrinho-de-guerra', 'Carrinho de Guerra', 'area', 'neutro', 10, 12, 2, 'Área 3x3: 100% +10% de ATQ por nível +1% por 100 de peso carregado.', { col: 2, lin: 2 }, [{ id: 'mochila-reforcada', nivel: 5 }]),
  s('mercador', 'faro-de-lucro', 'Faro de Lucro', 'passiva', 'neutro', 10, 0, 0, '+3% Coroas dos monstros por nível.', { col: 4, lin: 2 }),
  s('mercador', 'arremesso-de-moedas', 'Arremesso de Moedas', 'ativa', 'neutro', 10, 5, 0, 'Gasta 10 x nível Coroas e causa dano igual ao dobro disso, ignora DEF.', { col: 6, lin: 2 }, [{ id: 'faro-de-lucro', nivel: 3 }]),

  s('ferreiro', 'forja', 'Forja', 'passiva', 'neutro', 10, 0, 0, 'Cria armas de minérios. +5% de sucesso no refino por nível.', { col: 1, lin: 1 }),
  s('ferreiro', 'tempera', 'Têmpera', 'buff', 'fogo', 5, 30, 60, 'Grupo ganha +5% ATQ por nível por 60s.', { col: 3, lin: 1 }),
  s('ferreiro', 'martelada-atordoante', 'Martelada Atordoante', 'area', 'terra', 5, 15, 4, 'Área 5x5: atordoa 2s com 20% +10% por nível de chance.', { col: 5, lin: 1 }),

  s('alquimista', 'preparar-pocoes', 'Preparar Poções', 'passiva', 'neutro', 10, 0, 0, 'Cria poções com ervas dos monstros. +4% de sucesso por nível.', { col: 1, lin: 1 }),
  s('alquimista', 'bomba-acida', 'Bomba Ácida', 'ativa', 'veneno', 10, 18, 2, '150% +20% por nível. Reduz a DEF do alvo.', { col: 3, lin: 1 }),
  s('alquimista', 'golem-de-bolso', 'Golem de Bolso', 'invocacao', 'terra', 5, 50, 0, 'Invoca um ajudante que luta junto e segura 1 monstro.', { col: 5, lin: 1 }),

  s('mestre-forjador', 'forja-estelar', 'Forja Estelar', 'passiva', 'fogo', 5, 0, 0, 'Pode refinar até +12 e forjar armas com 1 slot extra.', { col: 3, lin: 1 }),
  s('grande-transmutador', 'grande-transmutacao', 'Grande Transmutação', 'ativa', 'neutro', 5, 60, 60, 'Transforma 10 materiais comuns em 1 raro (20% +15% por nível).', { col: 3, lin: 1 }),
];
