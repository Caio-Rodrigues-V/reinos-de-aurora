import { s, type SkillDef } from './types';

export const SKILLS_ESPADACHIM: SkillDef[] = [
  s('espadachim', 'lamina-treinada', 'Lâmina Treinada', 'passiva', 'neutro', 10, 0, 0, '+4 ATQ com espadas por nível.', { col: 0, lin: 0 }),
  s('espadachim', 'golpe-pesado', 'Golpe Pesado', 'ativa', 'neutro', 10, 8, 0, 'Dano de 150% +20% por nível.', { col: 2, lin: 0 }),
  s('espadachim', 'explosao-de-aco', 'Explosão de Aço', 'area', 'fogo', 10, 15, 3, 'Dano de fogo em área 3x3 de 200% +25% por nível.', { col: 4, lin: 0 }, [{ id: 'golpe-pesado', nivel: 5 }]),
  s('espadachim', 'pele-de-ferro', 'Pele de Ferro', 'passiva', 'neutro', 10, 0, 0, '+2% HP máx. e +1 DEF por nível.', { col: 0, lin: 2 }),
  s('espadachim', 'folego-de-batalha', 'Fôlego de Batalha', 'passiva', 'neutro', 5, 0, 0, 'Regenera HP também em combate: 1% do HP máx. a cada 10s por nível.', { col: 2, lin: 2 }, [{ id: 'pele-de-ferro', nivel: 3 }]),
  s('espadachim', 'grito-de-desafio', 'Grito de Desafio', 'buff', 'neutro', 5, 10, 8, 'Atrai até 1 +1 por nível monstros próximos e reduz a DEF deles em 5% por nível por 10s.', { col: 4, lin: 2 }),

  s('paladino', 'escudo-devoto', 'Escudo Devoto', 'buff', 'sagrado', 10, 20, 60, 'Reflete 3% +2% por nível do dano corpo a corpo recebido.', { col: 1, lin: 1 }),
  s('paladino', 'martelo-da-aurora', 'Martelo da Aurora', 'area', 'sagrado', 10, 25, 4, 'Área 3x3: 250% +30% de dano sagrado por nível.', { col: 3, lin: 1 }),
  s('paladino', 'guarda-sagrada', 'Guarda Sagrada', 'buff', 'sagrado', 5, 30, 90, 'Grupo recebe 5% +3% por nível menos dano por 60s.', { col: 5, lin: 1 }),

  s('berserker', 'furia-rubra', 'Fúria Rubra', 'buff', 'fogo', 10, 25, 60, '+5% ATQ por nível e -2% DEF por nível por 30s.', { col: 1, lin: 1 }),
  s('berserker', 'ciclone-de-aco', 'Ciclone de Aço', 'area', 'neutro', 10, 20, 2, 'Gira atingindo tudo em 3x3: 4 golpes de 70% +10% por nível.', { col: 3, lin: 1 }),
  s('berserker', 'sede-de-sangue', 'Sede de Sangue', 'passiva', 'neutro', 10, 0, 0, 'Recupera 0,5% por nível do dano causado como HP.', { col: 5, lin: 1 }),

  s('guardiao-celeste', 'juizo-estelar', 'Juízo Estelar', 'area', 'sagrado', 5, 80, 20, 'Estrelas caem em 7x7: 800% +200% por nível. Converte 10% do HP perdido em dano.', { col: 3, lin: 1 }),
  s('lorde-carmesim', 'ira-sem-fim', 'Ira Sem Fim', 'buff', 'fogo', 5, 60, 120, '+100% velocidade de ataque e HP não cai abaixo de 1 por 5s +1s por nível.', { col: 3, lin: 1 }),
];
