import type { ModoAtaqueBot } from '../bot';
import type { ClasseId } from '../types';

export type TipoHabilidade = 'passiva' | 'ativa';
export type TipoArma = 'adaga' | 'espada' | 'cajado' | 'arco' | 'maca' | 'machado';

export interface BonusPassivoHabilidade {
  ataqueFisicoPorNivel?: number;
  ataqueMagicoPorNivel?: number;
  defesaFisicaPorNivel?: number;
  esquivaPorNivel?: number;
  criticoPorNivel?: number;
  velocidadeAtaquePorNivel?: number;
  hpMaximoPorNivel?: number;
}

export interface DefinicaoHabilidade {
  id: string;
  nome: string;
  tipo: TipoHabilidade;
  nivelMaximo: number;
  custoSp: number;
  recargaTicks: number;
  multiplicadorDano: number;
  usaAtaqueMagico?: boolean;
  curaHpBase?: number;
  bonusPassivo?: BonusPassivoHabilidade;
  descricao: string;
}

export interface ProvaClasse {
  monstroId: string;
  monstroNome: string;
  quantidadeAbates: number;
  itemId: string;
  itemNome: string;
  quantidadeItem: number;
}

export interface PerfilBotSugerido {
  modo: ModoAtaqueBot;
  rotacaoHabilidades: string[];
  reservaSpBuffs: number;
  pocaoHpPercent: number;
  pocaoSpPercent: number;
}

export interface DefinicaoClasseCompleta {
  id: ClasseId;
  nome: string;
  nivelClasseMaximo: number;
  multiplicadorHp: number;
  multiplicadorSp: number;
  armasPermitidas: TipoArma[];
  descricao: string;
  prova?: ProvaClasse;
  habilidades: DefinicaoHabilidade[];
  perfilBotSugerido?: PerfilBotSugerido;
}

export const CATALOGO_CLASSES: Record<ClasseId, DefinicaoClasseCompleta> = {
  aprendiz: {
    id: 'aprendiz',
    nome: 'Aprendiz',
    nivelClasseMaximo: 10,
    multiplicadorHp: 1.0,
    multiplicadorSp: 1.0,
    armasPermitidas: ['adaga', 'espada', 'maca'],
    descricao: 'Viajante iniciante descobrindo seu caminho nos Reinos de Aurora.',
    habilidades: [
      {
        id: 'basico-vigor',
        nome: 'Vigor de Viajante',
        tipo: 'passiva',
        nivelMaximo: 5,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { hpMaximoPorNivel: 12 },
        descricao: 'Aumenta o HP máximo em +12 por nível.',
      },
      {
        id: 'basico-golpe',
        nome: 'Golpe Improvisado',
        tipo: 'ativa',
        nivelMaximo: 4,
        custoSp: 5,
        recargaTicks: 6,
        multiplicadorDano: 1.35,
        descricao: 'Ataque direto que causa 135% (+15%/nv) do ataque físico.',
      },
    ],
  },
  espadachim: {
    id: 'espadachim',
    nome: 'Espadachim',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.25,
    multiplicadorSp: 0.95,
    armasPermitidas: ['espada', 'adaga', 'machado'],
    descricao: 'Combatente de linha de frente especialista em lâminas e vigor.',
    prova: {
      monstroId: 'besouro-lixa',
      monstroNome: 'Besouro-Lixa',
      quantidadeAbates: 6,
      itemId: 'casca-aspera',
      itemNome: 'Casca Áspera',
      quantidadeItem: 2,
    },
    habilidades: [
      {
        id: 'esp-maestria',
        nome: 'Maestria em Lâminas',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { ataqueFisicoPorNivel: 4 },
        descricao: '+4 de Ataque Físico por nível.',
      },
      {
        id: 'esp-couraca',
        nome: 'Postura Firme',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { defesaFisicaPorNivel: 2, hpMaximoPorNivel: 20 },
        descricao: '+2 de Defesa Física e +20 de HP máximo por nível.',
      },
      {
        id: 'esp-corte-firme',
        nome: 'Corte Firme',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 8,
        recargaTicks: 6,
        multiplicadorDano: 1.6,
        descricao: 'Golpe pesado com 160% (+12%/nv) de dano físico.',
      },
      {
        id: 'esp-investida',
        nome: 'Investida de Aurora',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 14,
        recargaTicks: 10,
        multiplicadorDano: 2.1,
        descricao: 'Avanço poderoso com 210% (+15%/nv) de dano físico.',
      },
      {
        id: 'esp-folego',
        nome: 'Fôlego de Batalha',
        tipo: 'ativa',
        nivelMaximo: 5,
        custoSp: 12,
        recargaTicks: 16,
        multiplicadorDano: 0,
        curaHpBase: 55,
        descricao: 'Recupera HP próprio no meio da caçada.',
      },
    ],
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['esp-investida', 'esp-corte-firme', 'esp-folego'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 45,
      pocaoSpPercent: 40,
    },
  },
  arcanista: {
    id: 'arcanista',
    nome: 'Arcanista',
    nivelClasseMaximo: 40,
    multiplicadorHp: 0.9,
    multiplicadorSp: 1.45,
    armasPermitidas: ['cajado', 'adaga'],
    descricao: 'Estudioso das correntes arcanas capaz de conjurações devastadoras.',
    prova: {
      monstroId: 'cogumini',
      monstroNome: 'Cogumíni',
      quantidadeAbates: 6,
      itemId: 'esporo-doce',
      itemNome: 'Esporo Doce',
      quantidadeItem: 2,
    },
    habilidades: [
      {
        id: 'arc-intelecto',
        nome: 'Mente Cristalizada',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { ataqueMagicoPorNivel: 5 },
        descricao: '+5 de Ataque Mágico por nível.',
      },
      {
        id: 'arc-barreira',
        nome: 'Véu Etéreo',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { defesaFisicaPorNivel: 1, esquivaPorNivel: 2 },
        descricao: '+1 de Defesa Física e +2 de Esquiva por nível.',
      },
      {
        id: 'arc-dardo',
        nome: 'Dardo Astral',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 9,
        recargaTicks: 5,
        multiplicadorDano: 1.75,
        usaAtaqueMagico: true,
        descricao: 'Projétil mágico rápido com 175% (+12%/nv) de ATQM.',
      },
      {
        id: 'arc-chama',
        nome: 'Chama Solar',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 16,
        recargaTicks: 9,
        multiplicadorDano: 2.35,
        usaAtaqueMagico: true,
        descricao: 'Explosão mágica intensa com 235% (+15%/nv) de ATQM.',
      },
      {
        id: 'arc-geada',
        nome: 'Estilhaço Glacial',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 12,
        recargaTicks: 7,
        multiplicadorDano: 1.95,
        usaAtaqueMagico: true,
        descricao: 'Lança de gelo com 195% (+13%/nv) de ATQM.',
      },
    ],
    perfilBotSugerido: {
      modo: 'so_habilidades',
      rotacaoHabilidades: ['arc-chama', 'arc-geada', 'arc-dardo'],
      reservaSpBuffs: 15,
      pocaoHpPercent: 55,
      pocaoSpPercent: 60,
    },
  },
  batedor: {
    id: 'batedor',
    nome: 'Batedor',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.05,
    multiplicadorSp: 1.1,
    armasPermitidas: ['arco', 'adaga'],
    descricao: 'Atirador ágil com alta precisão, velocidade e golpes críticos.',
    prova: {
      monstroId: 'gelinho',
      monstroNome: 'Gelinho',
      quantidadeAbates: 8,
      itemId: 'gota-gelada',
      itemNome: 'Gota Gelada',
      quantidadeItem: 3,
    },
    habilidades: [
      {
        id: 'bat-olho',
        nome: 'Olho de Falcão',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { criticoPorNivel: 1.2, velocidadeAtaquePorNivel: 0.04 },
        descricao: '+1,2% de Crítico e +0,04/s de Vel. de Ataque por nível.',
      },
      {
        id: 'bat-passo',
        nome: 'Passo Leve',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { esquivaPorNivel: 3 },
        descricao: '+3 de Esquiva por nível.',
      },
      {
        id: 'bat-disparo-duplo',
        nome: 'Disparo Duplo',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 8,
        recargaTicks: 5,
        multiplicadorDano: 1.7,
        descricao: 'Dois disparos rápidos somando 170% (+12%/nv) de ATQ.',
      },
      {
        id: 'bat-flecha-perfurante',
        nome: 'Flecha Perfurante',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 13,
        recargaTicks: 8,
        multiplicadorDano: 2.15,
        descricao: 'Disparo concentrado com 215% (+14%/nv) de ATQ.',
      },
      {
        id: 'bat-rajada',
        nome: 'Rajada de Vento',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 10,
        recargaTicks: 7,
        multiplicadorDano: 1.85,
        descricao: 'Série ágil de flechas com 185% (+12%/nv) de ATQ.',
      },
    ],
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['bat-flecha-perfurante', 'bat-disparo-duplo', 'bat-rajada'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 45,
      pocaoSpPercent: 45,
    },
  },
  trapaceiro: {
    id: 'trapaceiro',
    nome: 'Trapaceiro',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.05,
    multiplicadorSp: 1.05,
    armasPermitidas: ['adaga', 'espada', 'arco'],
    descricao: 'Especialista em esquiva, ataques velozes e golpes furtivos.',
    prova: {
      monstroId: 'cogumini',
      monstroNome: 'Cogumíni',
      quantidadeAbates: 6,
      itemId: 'esporo-doce',
      itemNome: 'Esporo Doce',
      quantidadeItem: 2,
    },
    habilidades: [
      {
        id: 'tra-reflexos',
        nome: 'Reflexos Sombrios',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { esquivaPorNivel: 4, velocidadeAtaquePorNivel: 0.05 },
        descricao: '+4 de Esquiva e +0,05/s de Vel. de Ataque por nível.',
      },
      {
        id: 'tra-ponto-vital',
        nome: 'Ponto Vital',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { criticoPorNivel: 1.5, ataqueFisicoPorNivel: 2 },
        descricao: '+1,5% de Crítico e +2 de Ataque Físico por nível.',
      },
      {
        id: 'tra-estocada',
        nome: 'Estocada Furtiva',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 8,
        recargaTicks: 5,
        multiplicadorDano: 1.75,
        descricao: 'Golpe preciso nas brechas com 175% (+13%/nv) de ATQ.',
      },
      {
        id: 'tra-corte-duplo',
        nome: 'Corte Cruzado',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 14,
        recargaTicks: 8,
        multiplicadorDano: 2.25,
        descricao: 'Combinação dupla causando 225% (+15%/nv) de ATQ.',
      },
      {
        id: 'tra-toxina',
        nome: 'Lâmina Tóxica',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 11,
        recargaTicks: 7,
        multiplicadorDano: 1.9,
        descricao: 'Ataque corrosivo com 190% (+12%/nv) de ATQ.',
      },
    ],
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['tra-corte-duplo', 'tra-estocada', 'tra-toxina'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 45,
      pocaoSpPercent: 45,
    },
  },
  clerigo: {
    id: 'clerigo',
    nome: 'Clérigo',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.15,
    multiplicadorSp: 1.35,
    armasPermitidas: ['maca', 'cajado'],
    descricao: 'Guardião devoto capaz de curar ferimentos e punir com luz.',
    prova: {
      monstroId: 'gelinho',
      monstroNome: 'Gelinho',
      quantidadeAbates: 6,
      itemId: 'gota-gelada',
      itemNome: 'Gota Gelada',
      quantidadeItem: 3,
    },
    habilidades: [
      {
        id: 'cle-fe',
        nome: 'Vontade Serena',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { hpMaximoPorNivel: 18, defesaFisicaPorNivel: 2 },
        descricao: '+18 de HP máximo e +2 de Defesa Física por nível.',
      },
      {
        id: 'cle-luz-interior',
        nome: 'Luz Interior',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { ataqueMagicoPorNivel: 3, ataqueFisicoPorNivel: 2 },
        descricao: '+3 ATQM e +2 ATQ por nível.',
      },
      {
        id: 'cle-curar',
        nome: 'Luz Restauradora',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 12,
        recargaTicks: 8,
        multiplicadorDano: 0,
        curaHpBase: 85,
        descricao: 'Restaura 85 (+20/nv) de HP instantaneamente.',
      },
      {
        id: 'cle-raio-sagrado',
        nome: 'Centelha Sagrada',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 10,
        recargaTicks: 6,
        multiplicadorDano: 1.7,
        usaAtaqueMagico: true,
        descricao: 'Feixe luminoso causando 170% (+13%/nv) de ATQM.',
      },
      {
        id: 'cle-martelo',
        nome: 'Impacto Consagrado',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 11,
        recargaTicks: 7,
        multiplicadorDano: 1.85,
        descricao: 'Golpe de maça com 185% (+12%/nv) de ATQ.',
      },
    ],
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['cle-curar', 'cle-raio-sagrado', 'cle-martelo'],
      reservaSpBuffs: 30,
      pocaoHpPercent: 40,
      pocaoSpPercent: 55,
    },
  },
  mercador: {
    id: 'mercador',
    nome: 'Mercador',
    nivelClasseMaximo: 40,
    multiplicadorHp: 1.15,
    multiplicadorSp: 1.0,
    armasPermitidas: ['machado', 'maca', 'espada', 'adaga'],
    descricao: 'Negociante resistente que transforma força e Coroas em poder.',
    prova: {
      monstroId: 'besouro-lixa',
      monstroNome: 'Besouro-Lixa',
      quantidadeAbates: 6,
      itemId: 'casca-aspera',
      itemNome: 'Casca Áspera',
      quantidadeItem: 2,
    },
    habilidades: [
      {
        id: 'mer-carga',
        nome: 'Força de Carga',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { ataqueFisicoPorNivel: 3, hpMaximoPorNivel: 15 },
        descricao: '+3 ATQ e +15 HP máximo por nível.',
      },
      {
        id: 'mer-pechincha',
        nome: 'Olhar Afiado',
        tipo: 'passiva',
        nivelMaximo: 10,
        custoSp: 0,
        recargaTicks: 0,
        multiplicadorDano: 0,
        bonusPassivo: { criticoPorNivel: 1, defesaFisicaPorNivel: 1 },
        descricao: '+1% de Crítico e +1 de Defesa Física por nível.',
      },
      {
        id: 'mer-golpe-pesado',
        nome: 'Golpe de Machadinha',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 9,
        recargaTicks: 6,
        multiplicadorDano: 1.7,
        descricao: 'Ataque bruto com 170% (+12%/nv) de ATQ.',
      },
      {
        id: 'mer-impacto-dourado',
        nome: 'Impacto Dourado',
        tipo: 'ativa',
        nivelMaximo: 10,
        custoSp: 15,
        recargaTicks: 9,
        multiplicadorDano: 2.3,
        descricao: 'Golpe devastador com 230% (+15%/nv) de ATQ.',
      },
      {
        id: 'mer-grito',
        nome: 'Impulso de Vigor',
        tipo: 'ativa',
        nivelMaximo: 5,
        custoSp: 10,
        recargaTicks: 14,
        multiplicadorDano: 0,
        curaHpBase: 50,
        descricao: 'Recupera fôlego durante longas expedições.',
      },
    ],
    perfilBotSugerido: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: ['mer-impacto-dourado', 'mer-golpe-pesado', 'mer-grito'],
      reservaSpBuffs: 20,
      pocaoHpPercent: 50,
      pocaoSpPercent: 40,
    },
  },
};

export const PRIMEIRAS_CLASSES: ClasseId[] = [
  'espadachim',
  'arcanista',
  'batedor',
  'trapaceiro',
  'clerigo',
  'mercador',
];

export function buscarHabilidadeClasse(
  classe: ClasseId,
  habilidadeId: string
): DefinicaoHabilidade | undefined {
  return CATALOGO_CLASSES[classe].habilidades.find(
    (h) => h.id === habilidadeId
  );
}
