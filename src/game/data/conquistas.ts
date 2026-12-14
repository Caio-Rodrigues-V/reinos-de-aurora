import type { SaveJogo } from '../save';

export type CategoriaConquista =
  | 'caca'
  | 'progressao'
  | 'colecao'
  | 'riqueza'
  | 'forja'
  | 'social'
  | 'desafio';

export interface DefinicaoConquista {
  id: string;
  categoria: CategoriaConquista;
  nome: string;
  descricao: string;
  pontos: number;
  tituloRecompensa?: string;
  progresso: (save: SaveJogo) => { atual: number; meta: number };
}

function totalAbates(diario: Record<string, number>): number {
  return Object.values(diario).reduce((acc, v) => acc + v, 0);
}

function maxRefinoPersonagem(save: SaveJogo): number {
  const todos = [
    ...Object.values(save.personagem.equipamentos).filter(Boolean),
    ...save.personagem.mochila,
  ];
  return todos.reduce((mx, it) => Math.max(mx, it?.nivelRefino ?? 0), 0);
}

export const CATALOGO_CONQUISTAS: DefinicaoConquista[] = [
  // Caça (12)
  ...[100, 500, 1000, 2500, 5000, 10000, 25000, 50000].map((meta, i) => ({
    id: `caca-total-${meta}`,
    categoria: 'caca' as const,
    nome: `Caçador ${['Iniciante', 'Ativo', 'Veterano', 'Implacável', 'Elite', 'Mestre', 'Soberano', 'Lendário'][i]}`,
    descricao: `Abata ${meta.toLocaleString('pt-BR')} monstros no total.`,
    pontos: 10 + i * 5,
    tituloRecompensa: meta === 10000 ? 'Exterminador' : undefined,
    progresso: (s: SaveJogo) => ({
      atual: Math.min(meta, totalAbates(s.diarioAbates ?? {})),
      meta,
    }),
  })),
  {
    id: 'caca-lobos-100',
    categoria: 'caca',
    nome: 'Caçador de Lobos',
    descricao: 'Abata 100 Lobos Cinza.',
    pontos: 20,
    tituloRecompensa: 'Caçador de Lobos',
    progresso: (s) => ({ atual: Math.min(100, s.diarioAbates?.['lobo-cinza'] ?? 0), meta: 100 }),
  },
  {
    id: 'caca-gelinho-1000',
    categoria: 'caca',
    nome: 'Pesadelo dos Gelinhos',
    descricao: 'Abata 1.000 Gelinhos.',
    pontos: 20,
    progresso: (s) => ({ atual: Math.min(1000, s.diarioAbates?.gelinho ?? 0), meta: 1000 }),
  },
  {
    id: 'caca-chefes-10',
    categoria: 'caca',
    nome: 'Matador de Chefes',
    descricao: 'Derrote 10 chefes de mapa.',
    pontos: 30,
    tituloRecompensa: 'Caça-Chefes',
    progresso: (s) => ({
      atual: Math.min(10, Object.values(s.chefesDerrotados ?? {}).reduce((a, b) => a + b, 0)),
      meta: 10,
    }),
  },
  {
    id: 'caca-chefes-50',
    categoria: 'caca',
    nome: 'Terror dos Chefes',
    descricao: 'Derrote 50 chefes de mapa.',
    pontos: 40,
    progresso: (s) => ({
      atual: Math.min(50, Object.values(s.chefesDerrotados ?? {}).reduce((a, b) => a + b, 0)),
      meta: 50,
    }),
  },

  // Progressão (10)
  ...[10, 25, 40, 60, 80, 99].map((nv, i) => ({
    id: `prog-nv-${nv}`,
    categoria: 'progressao' as const,
    nome: `Nível Base ${nv}`,
    descricao: `Alcance o Nível Base ${nv}.`,
    pontos: 15 + i * 5,
    tituloRecompensa: nv === 99 ? 'Ápice Mortal' : undefined,
    progresso: (s: SaveJogo) => ({ atual: Math.min(nv, s.personagem.nivelBase), meta: nv }),
  })),
  {
    id: 'prog-1-classe',
    categoria: 'progressao',
    nome: 'Primeira Escolha',
    descricao: 'Evolua para uma 1ª classe.',
    pontos: 20,
    progresso: (s) => ({
      atual: s.personagem.classe !== 'aprendiz' ? 1 : 0,
      meta: 1,
    }),
  },
  {
    id: 'prog-renascer-1',
    categoria: 'progressao',
    nome: 'Despertar Celeste',
    descricao: 'Realize seu primeiro Renascimento.',
    pontos: 40,
    tituloRecompensa: 'Transcendido',
    progresso: (s) => ({ atual: Math.min(1, s.personagem.renascimentos ?? 0), meta: 1 }),
  },
  {
    id: 'prog-renascer-3',
    categoria: 'progressao',
    nome: 'Três Vidas',
    descricao: 'Alcance 3 Renascimentos.',
    pontos: 50,
    progresso: (s) => ({ atual: Math.min(3, s.personagem.renascimentos ?? 0), meta: 3 }),
  },
  {
    id: 'prog-renascer-5',
    categoria: 'progressao',
    nome: 'Imortal de Aurora',
    descricao: 'Alcance o máximo de 5 Renascimentos.',
    pontos: 60,
    tituloRecompensa: 'Lenda Eterna',
    progresso: (s) => ({ atual: Math.min(5, s.personagem.renascimentos ?? 0), meta: 5 }),
  },

  // Coleção (10)
  ...[1, 5, 10, 20, 28].map((qtd, i) => ({
    id: `col-cartas-${qtd}`,
    categoria: 'colecao' as const,
    nome: `Colecionador de Cartas (${qtd})`,
    descricao: `Registre ${qtd} cartas diferentes no Álbum.`,
    pontos: 15 + i * 10,
    tituloRecompensa: qtd === 28 ? 'Mestre das Cartas' : undefined,
    progresso: (s: SaveJogo) => ({
      atual: Math.min(qtd, Object.keys(s.personagem.albumCartas ?? {}).length),
      meta: qtd,
    }),
  })),
  ...[1, 3, 5].map((qtd, i) => ({
    id: `col-mascotes-${qtd}`,
    categoria: 'colecao' as const,
    nome: `Domador de Mascotes (${qtd})`,
    descricao: `Capture ${qtd} mascote(s) diferente(s).`,
    pontos: 15 + i * 10,
    progresso: (s: SaveJogo) => ({
      atual: Math.min(qtd, Object.keys(s.personagem.mascotes ?? {}).length),
      meta: qtd,
    }),
  })),
  {
    id: 'col-missoes-12',
    categoria: 'colecao',
    nome: 'Cronista de Aurora',
    descricao: 'Conclua 12 missões de história ou mentor.',
    pontos: 30,
    progresso: (s) => ({ atual: Math.min(12, s.missoesConcluidas?.length ?? 0), meta: 12 }),
  },
  {
    id: 'col-selos-50',
    categoria: 'colecao',
    nome: 'Caçador Condecorado',
    descricao: 'Acumule 50 Selos de Caça na conta.',
    pontos: 25,
    progresso: (s) => ({ atual: Math.min(50, s.personagem.selosCaca ?? 0), meta: 50 }),
  },

  // Riqueza (8)
  ...[1000, 10000, 50000, 250000, 1000000, 5000000].map((meta, i) => ({
    id: `riq-coroas-${meta}`,
    categoria: 'riqueza' as const,
    nome: `Tesouro ${i + 1}`,
    descricao: `Possua ${meta.toLocaleString('pt-BR')} Coroas.`,
    pontos: 10 + i * 10,
    tituloRecompensa: meta === 1000000 ? 'Milionário de Aurora' : undefined,
    progresso: (s: SaveJogo) => ({ atual: Math.min(meta, s.personagem.coroas), meta }),
  })),
  {
    id: 'riq-expansao-100',
    categoria: 'riqueza',
    nome: 'Mochila Sem Fundo',
    descricao: 'Expanda a mochila ao máximo (+100 peso).',
    pontos: 25,
    progresso: (s) => ({ atual: Math.min(100, s.personagem.expansaoPeso ?? 0), meta: 100 }),
  },
  {
    id: 'riq-cosmeticos-2',
    categoria: 'riqueza',
    nome: 'Guarda-Roupa Real',
    descricao: 'Adquira 2 cosméticos ou títulos na loja.',
    pontos: 20,
    progresso: (s) => ({
      atual: Math.min(2, s.personagem.cosmeticosComprados?.length ?? 0),
      meta: 2,
    }),
  },

  // Forja (6)
  ...[1, 4, 7, 9, 10].map((ref, i) => ({
    id: `forja-ref-${ref}`,
    categoria: 'forja' as const,
    nome: `Forja +${ref}`,
    descricao: `Alcance refino +${ref} em um equipamento.`,
    pontos: 15 + i * 10,
    tituloRecompensa: ref === 10 ? 'Lendário +10' : undefined,
    progresso: (s: SaveJogo) => ({ atual: Math.min(ref, maxRefinoPersonagem(s)), meta: ref }),
  })),
  {
    id: 'forja-encanto-1',
    categoria: 'forja',
    nome: 'Toque Rúnico',
    descricao: 'Encante um equipamento +7 ou superior.',
    pontos: 25,
    progresso: (s) => {
      const tem = [
        ...Object.values(s.personagem.equipamentos).filter(Boolean),
        ...s.personagem.mochila,
      ].some((it) => Boolean(it?.encanto));
      return { atual: tem ? 1 : 0, meta: 1 };
    },
  },

  // Social (6)
  ...[1, 5, 10].map((dias, i) => ({
    id: `soc-login-${dias}`,
    categoria: 'social' as const,
    nome: `Presença Fiel (${dias}d)`,
    descricao: `Registre ${dias} dia(s) de login diário.`,
    pontos: 10 + i * 10,
    progresso: (s: SaveJogo) => ({
      atual: Math.min(dias, s.loginDiario?.diaAtual ?? 0),
      meta: dias,
    }),
  })),
  {
    id: 'soc-vip',
    categoria: 'social',
    nome: 'Benfeitor de Aurora',
    descricao: 'Ative o Passe VIP.',
    pontos: 20,
    progresso: (s) => ({ atual: s.isVip ? 1 : 0, meta: 1 }),
  },
  {
    id: 'soc-frase',
    categoria: 'social',
    nome: 'Cartão de Visitas',
    descricao: 'Defina uma frase personalizada no perfil.',
    pontos: 10,
    progresso: (s) => ({
      atual: (s.personagem.frasePerfil?.trim().length ?? 0) > 0 ? 1 : 0,
      meta: 1,
    }),
  },
  {
    id: 'soc-trilha',
    categoria: 'social',
    nome: 'Rumo Definido',
    descricao: 'Escolha sua trilha inicial de jornada.',
    pontos: 10,
    progresso: (s) => ({ atual: s.trilhaMissao ? 1 : 0, meta: 1 }),
  },

  // Desafio (8)
  ...[5, 15, 30, 50].map((andar, i) => ({
    id: `des-torre-${andar}`,
    categoria: 'desafio' as const,
    nome: `Escalador da Torre (${andar})`,
    descricao: `Alcance o andar ${andar} da Torre Infinita.`,
    pontos: 15 + i * 15,
    tituloRecompensa: andar === 50 ? 'Mestre da Torre' : undefined,
    progresso: (s: SaveJogo) => ({
      atual: Math.min(andar, s.torre?.andarMaximo ?? 0),
      meta: andar,
    }),
  })),
  {
    id: 'des-masmorra-1',
    categoria: 'desafio',
    nome: 'Explorador de Masmorras',
    descricao: 'Conclua uma masmorra de farm.',
    pontos: 20,
    progresso: (s) => ({
      atual: Object.keys(s.masmorras?.recordes ?? {}).length > 0 ? 1 : 0,
      meta: 1,
    }),
  },
  {
    id: 'des-masmorra-s',
    categoria: 'desafio',
    nome: 'Nota S Impecável',
    descricao: 'Conquiste nota S em qualquer masmorra.',
    pontos: 40,
    tituloRecompensa: 'Estrategista S',
    progresso: (s) => ({
      atual: Object.values(s.masmorras?.recordes ?? {}).some(
        (r) => r.melhorNota === 'S'
      )
        ? 1
        : 0,
      meta: 1,
    }),
  },
  {
    id: 'des-raide-1',
    categoria: 'desafio',
    nome: 'Desafiante do Eclipse',
    descricao: 'Conclua a Raide Semanal Colosso do Eclipse.',
    pontos: 45,
    tituloRecompensa: 'Caçador do Eclipse',
    progresso: (s) => ({
      atual: (s.raideSemanal?.rankingSemanal?.length ?? 0) > 0 ? 1 : 0,
      meta: 1,
    }),
  },
  {
    id: 'des-almas-30',
    categoria: 'desafio',
    nome: 'Alma Estelar',
    descricao: 'Acumule 30 Almas Estelares.',
    pontos: 35,
    progresso: (s) => ({
      atual: Math.min(30, s.personagem.almasEstelares ?? 0),
      meta: 30,
    }),
  },
];

export function avaliarConquistas(save: SaveJogo): {
  desbloqueadas: string[];
  novas: DefinicaoConquista[];
  pontosTotais: number;
  bonusXpPercent: number;
  titulosDisponiveis: string[];
} {
  const ja = new Set(save.conquistasDesbloqueadas ?? []);
  const novas: DefinicaoConquista[] = [];
  let pontosTotais = 0;
  const titulosSet = new Set<string>(['Viajante de Aurora']);

  for (const c of CATALOGO_CONQUISTAS) {
    const p = c.progresso(save);
    const concluida = p.atual >= p.meta || ja.has(c.id);
    if (concluida) {
      if (!ja.has(c.id)) {
        novas.push(c);
        ja.add(c.id);
      }
      pontosTotais += c.pontos;
      if (c.tituloRecompensa) {
        titulosSet.add(c.tituloRecompensa);
      }
    }
  }

  return {
    desbloqueadas: Array.from(ja),
    novas,
    pontosTotais,
    bonusXpPercent: Math.min(10, Math.floor(pontosTotais / 100)),
    titulosDisponiveis: Array.from(titulosSet),
  };
}
