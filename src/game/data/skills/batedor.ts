import { s, type SkillDef } from './types';

export const SKILLS_BATEDOR: SkillDef[] = [
  s('batedor', 'olho-de-lince', 'Olho de Lince', 'passiva', 'neutro', 10, 0, 0, '+1 precisão e +1 DES por nível. Nível 10: +1 de alcance.', { col: 0, lin: 0 }),
  s('batedor', 'disparo-duplo', 'Disparo Duplo', 'ativa', 'neutro', 10, 10, 0, '2 flechas, cada uma com 100% +10% de ATQ por nível.', { col: 2, lin: 0 }),
  s('batedor', 'chuva-de-flechas', 'Chuva de Flechas', 'area', 'neutro', 10, 15, 2, 'Área 3x3: 80% +20% de ATQ por nível.', { col: 4, lin: 0 }, [{ id: 'disparo-duplo', nivel: 5 }]),
  s('batedor', 'foco-do-batedor', 'Foco do Batedor', 'buff', 'neutro', 10, 15, 60, '+1 AGI e +1 DES por nível por 60s.', { col: 0, lin: 2 }),
  s('batedor', 'passo-leve', 'Passo Leve', 'passiva', 'neutro', 10, 0, 0, '+2 esquiva por nível.', { col: 2, lin: 2 }),
  s('batedor', 'armadilha-de-espinhos', 'Armadilha de Espinhos', 'ativa', 'terra', 5, 10, 4, 'Prende o alvo por 1s +0,5s por nível e causa 100% de dano de terra.', { col: 4, lin: 2 }),

  s('cacador', 'falcao-companheiro', 'Falcão Companheiro', 'invocacao', 'vento', 10, 0, 0, 'Falcão ataca sozinho: 3% por nível de chance de dano extra (DES x 2).', { col: 1, lin: 1 }),
  s('cacador', 'tiro-perfurante', 'Tiro Perfurante', 'ativa', 'neutro', 10, 18, 1, 'Atravessa a linha: 200% +25% por nível.', { col: 3, lin: 1 }),
  s('cacador', 'armadilha-explosiva', 'Armadilha Explosiva', 'area', 'fogo', 5, 15, 3, 'Área 3x3: 100% +100% de dano de fogo por nível.', { col: 5, lin: 1 }),

  s('menestrel', 'cancao-de-vigor', 'Canção de Vigor', 'buff', 'neutro', 10, 30, 0, 'Aura: grupo regenera 1% do HP máx. por nível a cada 5s.', { col: 1, lin: 1 }),
  s('menestrel', 'balada-veloz', 'Balada Veloz', 'buff', 'vento', 10, 30, 0, 'Aura: +2% de velocidade de ataque do grupo por nível.', { col: 3, lin: 1 }),
  s('menestrel', 'nota-dissonante', 'Nota Dissonante', 'area', 'neutro', 10, 20, 2, 'Área 5x5: 120% +15% por nível, ignora esquiva.', { col: 5, lin: 1 }),

  s('patrulheiro-estelar', 'flecha-cadente', 'Flecha Cadente', 'area', 'vento', 5, 70, 10, 'Chuva de 10 flechas em 7x7, 200% +50% por nível cada.', { col: 3, lin: 1 }),
  s('bardo-da-aurora', 'sinfonia-do-amanhecer', 'Sinfonia do Amanhecer', 'buff', 'sagrado', 5, 100, 180, 'Grupo: +20% de todos os atributos e cura total.', { col: 3, lin: 1 }),
];
