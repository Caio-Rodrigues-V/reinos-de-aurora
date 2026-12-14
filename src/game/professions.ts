import { adicionarItemMochila, consumirItemPorId, contarItemPorId } from './inventory';
import type { Personagem } from './types';

export type ProfissaoId =
  | 'mineracao'
  | 'herbalismo'
  | 'culinaria'
  | 'forja'
  | 'costura'
  | 'joalheria';

export interface ProgressoProfissao {
  nivel: number; // 1..50
  xp: number;
  xpProximo: number;
}

export interface ComidaAtivaBuff {
  id: string;
  nome: string;
  bonusXpPercent: number;
  bonusHp: number;
  bonusCritico: number;
  ateMs: number;
}

export interface EstadoProfissoes {
  niveis: Record<ProfissaoId, ProgressoProfissao>;
  comidaAtiva: ComidaAtivaBuff | null;
}

export interface ReceitaProfissao {
  id: string;
  profissao: 'culinaria' | 'mineracao';
  nome: string;
  nivelMinimo: number;
  resultadoItemId: string;
  quantidadeResultado: number;
  materiais: Array<{ itemId: string; quantidade: number }>;
  xpProfissao: number;
}

export const RECEITAS_PROFISSOES: ReceitaProfissao[] = [
  {
    id: 'cul-ensopado',
    profissao: 'culinaria',
    nome: 'Ensopado de Aurora (+10% XP · 30 min)',
    nivelMinimo: 1,
    resultadoItemId: 'ensopado-aurora',
    quantidadeResultado: 1,
    materiais: [
      { itemId: 'gota-gelada', quantidade: 3 },
      { itemId: 'erva-aurora', quantidade: 2 },
    ],
    xpProfissao: 35,
  },
  {
    id: 'cul-carne',
    profissao: 'culinaria',
    nome: 'Assado de Vigor (+150 HP · 30 min)',
    nivelMinimo: 5,
    resultadoItemId: 'carne-vigor',
    quantidadeResultado: 1,
    materiais: [
      { itemId: 'presa-cinza', quantidade: 3 },
      { itemId: 'erva-nevoa', quantidade: 2 },
    ],
    xpProfissao: 55,
  },
  {
    id: 'cul-torta',
    profissao: 'culinaria',
    nome: 'Torta Estelar (+8% Crítico · 30 min)',
    nivelMinimo: 15,
    resultadoItemId: 'torta-critica',
    quantidadeResultado: 1,
    materiais: [
      { itemId: 'pena-estelar', quantidade: 2 },
      { itemId: 'erva-estelar', quantidade: 2 },
    ],
    xpProfissao: 90,
  },
  {
    id: 'min-forja',
    profissao: 'mineracao',
    nome: 'Fundir Minério de Forja',
    nivelMinimo: 1,
    resultadoItemId: 'minerio-forja',
    quantidadeResultado: 1,
    materiais: [
      { itemId: 'minerio-cobre', quantidade: 3 },
      { itemId: 'minerio-ferro', quantidade: 2 },
    ],
    xpProfissao: 30,
  },
  {
    id: 'min-brilhante',
    profissao: 'mineracao',
    nome: 'Fundir Minério Brilhante',
    nivelMinimo: 10,
    resultadoItemId: 'minerio-brilhante',
    quantidadeResultado: 1,
    materiais: [
      { itemId: 'minerio-prata', quantidade: 3 },
      { itemId: 'minerio-mithril', quantidade: 2 },
    ],
    xpProfissao: 75,
  },
];

export function criarEstadoProfissoesPadrao(): EstadoProfissoes {
  return {
    niveis: {
      mineracao: { nivel: 1, xp: 0, xpProximo: 50 },
      herbalismo: { nivel: 1, xp: 0, xpProximo: 50 },
      culinaria: { nivel: 1, xp: 0, xpProximo: 50 },
      forja: { nivel: 1, xp: 0, xpProximo: 50 },
      costura: { nivel: 1, xp: 0, xpProximo: 50 },
      joalheria: { nivel: 1, xp: 0, xpProximo: 50 },
    },
    comidaAtiva: null,
  };
}

export function ganharXpProfissao(
  estado: EstadoProfissoes,
  prof: ProfissaoId,
  xp: number
): boolean {
  const cur = estado.niveis[prof];
  if (!cur || cur.nivel >= 50 || xp <= 0) return false;
  cur.xp += xp;
  let subiu = false;
  while (cur.nivel < 50 && cur.xp >= cur.xpProximo) {
    cur.xp -= cur.xpProximo;
    cur.nivel += 1;
    cur.xpProximo = Math.floor(50 * cur.nivel * 1.15);
    subiu = true;
  }
  return subiu;
}

export function executarReceitaProfissao(
  personagem: Personagem,
  estado: EstadoProfissoes,
  receitaId: string
): { sucesso: boolean; mensagem: string } {
  const rec = RECEITAS_PROFISSOES.find((r) => r.id === receitaId);
  if (!rec) return { sucesso: false, mensagem: 'Receita inválida.' };
  const nv = estado.niveis[rec.profissao]?.nivel ?? 1;
  if (nv < rec.nivelMinimo) {
    return {
      sucesso: false,
      mensagem: `Exige ${rec.profissao} nível ${rec.nivelMinimo}.`,
    };
  }
  for (const m of rec.materiais) {
    if (contarItemPorId(personagem, m.itemId) < m.quantidade) {
      return { sucesso: false, mensagem: `Falta material: ${m.itemId} (${m.quantidade}x).` };
    }
  }
  const add = adicionarItemMochila(
    personagem,
    rec.resultadoItemId,
    rec.quantidadeResultado
  );
  if (!add.sucesso) return add;

  for (const m of rec.materiais) {
    consumirItemPorId(personagem, m.itemId, m.quantidade);
  }
  ganharXpProfissao(estado, rec.profissao, rec.xpProfissao);
  return { sucesso: true, mensagem: `${rec.nome} preparado!` };
}

export function usarComidaBuff(
  personagem: Personagem,
  estado: EstadoProfissoes,
  itemId: string,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  const configs: Record<
    string,
    { nome: string; bonusXpPercent: number; bonusHp: number; bonusCritico: number }
  > = {
    'ensopado-aurora': { nome: 'Ensopado de Aurora', bonusXpPercent: 10, bonusHp: 0, bonusCritico: 0 },
    'carne-vigor': { nome: 'Assado de Vigor', bonusXpPercent: 0, bonusHp: 150, bonusCritico: 0 },
    'torta-critica': { nome: 'Torta Estelar', bonusXpPercent: 0, bonusHp: 0, bonusCritico: 8 },
  };
  const cfg = configs[itemId];
  if (!cfg) return { sucesso: false, mensagem: 'Comida inválida.' };
  if (contarItemPorId(personagem, itemId) < 1) {
    return { sucesso: false, mensagem: 'Você não tem essa comida na mochila.' };
  }
  consumirItemPorId(personagem, itemId, 1);
  estado.comidaAtiva = {
    id: itemId,
    ...cfg,
    ateMs: agoraMs + 30 * 60_000,
  };
  return { sucesso: true, mensagem: `${cfg.nome} consumido (30 min)!` };
}
