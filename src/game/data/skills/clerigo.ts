import { s, type SkillDef } from './types';

export const SKILLS_CLERIGO: SkillDef[] = [
  s('clerigo', 'cura', 'Cura', 'cura', 'sagrado', 10, 10, 0, 'Cura (nível base + INT) x (4 + 4 x nível) / 8.', { col: 0, lin: 0 }),
  s('clerigo', 'bencao', 'Bênção', 'buff', 'sagrado', 10, 20, 0, '+1 FOR, INT e DES por nível por 240s.', { col: 2, lin: 0 }),
  s('clerigo', 'barreira-de-luz', 'Barreira de Luz', 'buff', 'sagrado', 5, 25, 20, 'Bloqueia os próximos 1 +1 por nível golpes.', { col: 4, lin: 0 }, [{ id: 'bencao', nivel: 5 }]),
  s('clerigo', 'passo-celeste', 'Passo Celeste', 'buff', 'sagrado', 10, 18, 0, '+1 AGI por nível e +10% de velocidade por 240s.', { col: 0, lin: 2 }),
  s('clerigo', 'luz-sagrada', 'Luz Sagrada', 'ativa', 'sagrado', 10, 12, 0, '125% +15% de ATQ mágico por nível. Dano dobrado em monstros de sombra.', { col: 2, lin: 2 }),
  s('clerigo', 'fe-inabalavel', 'Fé Inabalável', 'passiva', 'neutro', 10, 0, 0, '+2% SP máx. e +2 regeneração de SP por nível.', { col: 4, lin: 2 }),

  s('sacerdote', 'santuario', 'Santuário', 'area', 'sagrado', 10, 40, 10, 'Área 5x5: cura 50 +30 HP por nível a cada segundo por 10s.', { col: 1, lin: 1 }),
  s('sacerdote', 'ressurgir', 'Ressurgir', 'cura', 'sagrado', 4, 60, 30, 'Revive um aliado com 10% +20% de HP por nível.', { col: 3, lin: 1 }),
  s('sacerdote', 'exorcismo', 'Exorcismo', 'area', 'sagrado', 10, 40, 6, 'Área 5x5: 400% +40% sagrado por nível contra sombra; metade nos outros.', { col: 5, lin: 1 }),

  s('monge', 'esferas-de-chi', 'Esferas de Chi', 'buff', 'neutro', 5, 8, 0, 'Cria 1 esfera (máx. 1 por nível). Cada esfera dá +3 ATQ.', { col: 1, lin: 1 }),
  s('monge', 'golpe-do-dragao-interior', 'Golpe do Dragão Interior', 'ativa', 'neutro', 5, 50, 10, 'Gasta todas as esferas: 400% +200% por esfera, ignora DEF.', { col: 3, lin: 1 }, [{ id: 'esferas-de-chi', nivel: 5 }]),
  s('monge', 'punhos-em-sequencia', 'Punhos em Sequência', 'passiva', 'neutro', 10, 0, 0, '3% por nível de dar um combo de 3 golpes.', { col: 5, lin: 1 }),

  s('arauto-da-luz', 'milagre', 'Milagre', 'cura', 'sagrado', 5, 150, 300, 'Revive e cura todo o grupo. Imunidade a dano por 2s +1s por nível.', { col: 3, lin: 1 }),
  s('asceta-celeste', 'mil-punhos', 'Mil Punhos', 'ativa', 'neutro', 5, 70, 12, '20 golpes rápidos de 60% +15% por nível, ignora DEF.', { col: 3, lin: 1 }),
];
