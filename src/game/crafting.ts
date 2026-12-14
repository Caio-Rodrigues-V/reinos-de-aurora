import { buscarDefinicaoItem } from './data/items';
import {
  RECEITAS_CRAFT,
  buscarReceitaCraft,
  type ReceitaCraft,
} from './data/receitas';
import {
  adicionarItemMochila,
  consumirItemPorId,
  contarItemPorId,
} from './inventory';
import { sortearSlotsRuna } from './runes';
import {
  criarEstadoProfissoesPadrao,
  ganharXpProfissao,
  type EstadoProfissoes,
} from './professions';
import type { Personagem, QualidadeCraft } from './types';

export interface ItemFilaCraft {
  id: string;
  receitaId: string;
  inicioMs: number;
  fimMs: number;
}

export interface CraftConcluidoResumo {
  receitaId: string;
  itemId: string;
  itemNome: string;
  qualidade: QualidadeCraft;
  profissaoSubiu: boolean;
}

export const INFO_QUALIDADE: Record<
  QualidadeCraft,
  { nome: string; cor: string; mult: number }
> = {
  comum: { nome: 'Comum', cor: '#c8ccd8', mult: 1.0 },
  bom: { nome: 'Bom', cor: '#5fae4f', mult: 1.05 },
  excelente: { nome: 'Excelente', cor: '#4cc9f0', mult: 1.1 },
  obra_prima: { nome: 'Obra-prima', cor: '#ffd166', mult: 1.2 },
};

export function multiplicadorQualidade(qualidade?: QualidadeCraft): number {
  if (!qualidade) return 1;
  return INFO_QUALIDADE[qualidade]?.mult ?? 1;
}

export function limiteFilaCraft(isVip: boolean): number {
  return isVip ? 5 : 3;
}

export function sortearQualidadeCraft(
  nivelProfissao: number,
  rng: () => number = Math.random
): QualidadeCraft {
  const bonus = Math.min(15, Math.max(0, nivelProfissao - 1) * 0.3);
  const chanceObraPrima = 1 + bonus * 0.15;
  const chanceExcelente = 9 + bonus * 0.35;
  const chanceBom = 30 + bonus * 0.5;

  const roll = rng() * 100;
  if (roll < chanceObraPrima) return 'obra_prima';
  if (roll < chanceObraPrima + chanceExcelente) return 'excelente';
  if (roll < chanceObraPrima + chanceExcelente + chanceBom) return 'bom';
  return 'comum';
}

export function receitaDesbloqueada(
  rec: ReceitaCraft,
  receitasConhecidas?: string[]
): boolean {
  if (!rec.requerProjeto) return true;
  return Boolean(receitasConhecidas?.includes(rec.id));
}

export function aprenderProjeto(
  personagem: Personagem,
  receitasConhecidas: string[],
  itemUid: number
): { sucesso: boolean; mensagem: string; receitaId?: string } {
  const item = personagem.mochila.find((i) => i.uid === itemUid);
  if (!item) {
    return { sucesso: false, mensagem: 'Projeto não encontrado na mochila.' };
  }
  const rec = RECEITAS_CRAFT.find((r) => r.requerProjeto === item.itemId);
  if (!rec) {
    return { sucesso: false, mensagem: 'Este item não é um projeto de receita.' };
  }
  if (receitasConhecidas.includes(rec.id)) {
    return { sucesso: false, mensagem: 'Você já conhece esta receita.' };
  }
  consumirItemPorId(personagem, item.itemId, 1);
  receitasConhecidas.push(rec.id);
  const defRes = buscarDefinicaoItem(rec.resultadoItemId);
  return {
    sucesso: true,
    receitaId: rec.id,
    mensagem: `Projeto aprendido: ${defRes?.nome ?? rec.resultadoItemId}!`,
  };
}

export function enfileirarCraft(
  personagem: Personagem,
  profissoes: EstadoProfissoes | undefined,
  receitasConhecidas: string[] | undefined,
  filaCraft: ItemFilaCraft[],
  receitaId: string,
  isVip: boolean,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  const rec = buscarReceitaCraft(receitaId);
  if (!rec) return { sucesso: false, mensagem: 'Receita de craft inválida.' };

  if (!receitaDesbloqueada(rec, receitasConhecidas)) {
    return {
      sucesso: false,
      mensagem: 'Receita bloqueada: encontre e leia o Projeto correspondente.',
    };
  }

  const profs = profissoes ?? criarEstadoProfissoesPadrao();
  const nv = profs.niveis[rec.profissao]?.nivel ?? 1;
  if (nv < rec.nivelMinimo) {
    return {
      sucesso: false,
      mensagem: `Exige ${rec.profissao} nível ${rec.nivelMinimo}.`,
    };
  }

  const maxFila = limiteFilaCraft(isVip);
  if (filaCraft.length >= maxFila) {
    return {
      sucesso: false,
      mensagem: `Fila de craft cheia (${maxFila}/${maxFila}).`,
    };
  }

  if (personagem.coroas < rec.custoCoroas) {
    return {
      sucesso: false,
      mensagem: `Coroas insuficientes (custa ${rec.custoCoroas}).`,
    };
  }

  for (const mat of rec.materiais) {
    if (contarItemPorId(personagem, mat.itemId) < mat.quantidade) {
      const defMat = buscarDefinicaoItem(mat.itemId);
      return {
        sucesso: false,
        mensagem: `Falta material: ${defMat?.nome ?? mat.itemId} (${mat.quantidade}x).`,
      };
    }
  }

  personagem.coroas -= rec.custoCoroas;
  for (const mat of rec.materiais) {
    consumirItemPorId(personagem, mat.itemId, mat.quantidade);
  }

  const ultimoFim =
    filaCraft.length > 0 ? filaCraft[filaCraft.length - 1].fimMs : agoraMs;
  const inicioMs = Math.max(agoraMs, ultimoFim);
  const fimMs = inicioMs + rec.tempoSegundos * 1000;

  filaCraft.push({
    id: `${rec.id}-${inicioMs}-${filaCraft.length}`,
    receitaId: rec.id,
    inicioMs,
    fimMs,
  });

  const defRes = buscarDefinicaoItem(rec.resultadoItemId);
  return {
    sucesso: true,
    mensagem: `${defRes?.nome ?? rec.resultadoItemId} adicionado à fila (${rec.tempoSegundos}s).`,
  };
}

export function processarFilaCraft(
  personagem: Personagem,
  profissoes: EstadoProfissoes,
  filaCraft: ItemFilaCraft[],
  agoraMs = Date.now(),
  rng: () => number = Math.random
): CraftConcluidoResumo[] {
  const concluidos: CraftConcluidoResumo[] = [];

  while (filaCraft.length > 0 && filaCraft[0].fimMs <= agoraMs) {
    const entrada = filaCraft.shift()!;
    const rec = buscarReceitaCraft(entrada.receitaId);
    if (!rec) continue;

    const nv = profissoes.niveis[rec.profissao]?.nivel ?? 1;
    const qualidade = sortearQualidadeCraft(nv, rng);
    const add = adicionarItemMochila(personagem, rec.resultadoItemId, 1);
    if (add.sucesso) {
      const criado = [...personagem.mochila]
        .reverse()
        .find((i) => i.itemId === rec.resultadoItemId && !i.forjadoPor);
      if (criado) {
        criado.qualidade = qualidade;
        criado.forjadoPor = personagem.nome;
        criado.slotsRuna = sortearSlotsRuna(qualidade, rng);
        criado.runas = [];
        if (qualidade === 'obra_prima') {
          criado.slotsCarta = Math.min(4, (criado.slotsCarta ?? 0) + 1);
        }
      }
    }

    const profissaoSubiu = ganharXpProfissao(profissoes, rec.profissao, rec.xp);
    const defRes = buscarDefinicaoItem(rec.resultadoItemId);
    concluidos.push({
      receitaId: rec.id,
      itemId: rec.resultadoItemId,
      itemNome: defRes?.nome ?? rec.resultadoItemId,
      qualidade,
      profissaoSubiu,
    });
  }

  return concluidos;
}
