import type { ClasseId } from '../game/types';

export interface TemaMapaVisual {
  fundoPrincipal: string;
  fundoSecundario: string;
  grade: string;
  detalhe: string;
}

export const TEMAS_MAPAS: Record<string, TemaMapaVisual> = {
  'campos-de-aurora': {
    fundoPrincipal: '#10261b',
    fundoSecundario: '#163525',
    grade: 'rgba(110, 231, 183, 0.08)',
    detalhe: '#34d399',
  },
  'bosque-nebuloso': {
    fundoPrincipal: '#111f24',
    fundoSecundario: '#182c33',
    grade: 'rgba(94, 234, 212, 0.08)',
    detalhe: '#2dd4bf',
  },
  'ruinas-de-solis': {
    fundoPrincipal: '#261e12',
    fundoSecundario: '#362a19',
    grade: 'rgba(251, 191, 36, 0.08)',
    detalhe: '#f59e0b',
  },
  'desfiladeiro-da-bruma': {
    fundoPrincipal: '#111b2e',
    fundoSecundario: '#182742',
    grade: 'rgba(147, 197, 253, 0.09)',
    detalhe: '#60a5fa',
  },
  'pantano-de-cinza': {
    fundoPrincipal: '#1b1926',
    fundoSecundario: '#262336',
    grade: 'rgba(192, 132, 252, 0.08)',
    detalhe: '#a855f7',
  },
  'cidadela-de-vidro': {
    fundoPrincipal: '#10222d',
    fundoSecundario: '#163140',
    grade: 'rgba(103, 232, 249, 0.1)',
    detalhe: '#22d3ee',
  },
  'forja-vulcanica': {
    fundoPrincipal: '#281312',
    fundoSecundario: '#3b1c1a',
    grade: 'rgba(248, 113, 113, 0.09)',
    detalhe: '#ef4444',
  },
  'pico-estelar': {
    fundoPrincipal: '#141129',
    fundoSecundario: '#1e193d',
    grade: 'rgba(250, 204, 21, 0.1)',
    detalhe: '#fde047',
  },
};

export interface VisualClasse {
  cor: string;
  forma: 'circulo' | 'losango' | 'estrela' | 'escudo';
}

export function obterVisualClasse(classe: ClasseId): VisualClasse {
  if (classe === 'aprendiz') return { cor: '#94a3b8', forma: 'circulo' };
  if (classe === 'aprendiz-celeste') return { cor: '#fde047', forma: 'estrela' };
  if (
    classe === 'espadachim' ||
    classe === 'paladino' ||
    classe === 'berserker' ||
    classe === 'guardiao-celeste' ||
    classe === 'lorde-carmesim'
  ) {
    return { cor: '#ef4444', forma: 'escudo' };
  }
  if (
    classe === 'arcanista' ||
    classe === 'elementalista' ||
    classe === 'sabio' ||
    classe === 'arquimago-prismatico' ||
    classe === 'oraculo-arcano'
  ) {
    return { cor: '#8b5cf6', forma: 'estrela' };
  }
  if (
    classe === 'batedor' ||
    classe === 'cacador' ||
    classe === 'menestrel' ||
    classe === 'patrulheiro-estelar' ||
    classe === 'bardo-da-aurora'
  ) {
    return { cor: '#10b981', forma: 'losango' };
  }
  if (
    classe === 'trapaceiro' ||
    classe === 'sombra' ||
    classe === 'saqueador' ||
    classe === 'lamina-do-eclipse' ||
    classe === 'barao-das-sombras'
  ) {
    return { cor: '#6366f1', forma: 'losango' };
  }
  if (
    classe === 'clerigo' ||
    classe === 'sacerdote' ||
    classe === 'monge' ||
    classe === 'arauto-da-luz' ||
    classe === 'asceta-celeste'
  ) {
    return { cor: '#38bdf8', forma: 'circulo' };
  }
  return { cor: '#f59e0b', forma: 'escudo' };
}

export function obterCorMonstro(monstroId: string, isElite: boolean): string {
  if (isElite) return '#f59e0b';
  const mapaCores: Record<string, string> = {
    gelinho: '#38bdf8',
    cogumini: '#f472b6',
    'besouro-lixa': '#a3e635',
    'lobo-cinza': '#94a3b8',
    'vespa-fagulha': '#facc15',
    'esporo-sombrio': '#a855f7',
    'morcego-rubi': '#f43f5e',
    'golem-de-barro': '#d97706',
    'sentinela-quebrada': '#fb923c',
    'serpe-de-cinzas': '#9ca3af',
    'cavaleiro-oco': '#64748b',
    cristalino: '#22d3ee',
  };
  return mapaCores[monstroId] ?? '#e55353';
}

// Carregador opcional de spritesheet (usa placeholder caso o arquivo não exista em public/assets/)
const cacheSprites: Record<string, HTMLImageElement | null> = {};

export function tentarCarregarSpritesheet(
  chave: 'monsters' | 'classes'
): HTMLImageElement | null {
  if (chave in cacheSprites) {
    return cacheSprites[chave];
  }
  cacheSprites[chave] = null;
  const img = new Image();
  img.onload = () => {
    cacheSprites[chave] = img;
  };
  img.onerror = () => {
    cacheSprites[chave] = null;
  };
  img.src = `/assets/${chave}.png`;
  return null;
}
