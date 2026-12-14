import {
  buscarDefinicaoItem,
  type RaridadeItem,
  type SlotEquipamento,
} from './data/items';
import {
  buscarRunaPorId,
  detectarPalavrasRunicasNoItem,
  type EfeitoRuna,
  type SlotRunaPermitido,
  type TierRuna,
} from './data/runas';
import {
  adicionarItemMochila,
  consumirItemPorId,
  contarItemPorId,
  removerItemMochila,
} from './inventory';
import type { ItemNaMochila, Personagem } from './types';

export const PO_RUNICO_POR_RARIDADE: Record<RaridadeItem, number> = {
  comum: 2,
  incomum: 5,
  raro: 10,
  epico: 20,
  lendario: 40,
};

export const CUSTO_REMOCAO_RUNA: Record<TierRuna, number> = {
  menor: 500,
  maior: 1500,
  ancestral: 4000,
};

export function slotRunaDoEquipamento(
  slot?: SlotEquipamento | 'acessorio'
): SlotRunaPermitido | null {
  if (!slot) return null;
  if (slot === 'arma') return 'arma';
  if (slot === 'acessorio' || slot === 'acessorio1' || slot === 'acessorio2') {
    return 'acessorio';
  }
  return 'armadura';
}

export function sortearSlotsRuna(
  qualidade?: string,
  rng: () => number = Math.random
): number {
  if (qualidade === 'obra_prima') return 2;
  const r = rng();
  if (r < 0.25) return 2;
  if (r < 0.65) return 1;
  return 0;
}

function encontrarItemEquipamento(
  personagem: Personagem,
  itemUid: number
): ItemNaMochila | undefined {
  const naMochila = personagem.mochila.find((i) => i.uid === itemUid);
  if (naMochila) return naMochila;
  for (const eq of Object.values(personagem.equipamentos)) {
    if (eq && eq.uid === itemUid) return eq;
  }
  return undefined;
}

export function desmontarItem(
  personagem: Personagem,
  itemUid: number
): { sucesso: boolean; mensagem: string; poGanho: number } {
  const item = personagem.mochila.find((i) => i.uid === itemUid);
  if (!item) {
    return {
      sucesso: false,
      mensagem: 'Item não encontrado na mochila.',
      poGanho: 0,
    };
  }
  if (item.categoria !== 'equipamento') {
    return {
      sucesso: false,
      mensagem: 'Apenas equipamentos podem ser desmontados.',
      poGanho: 0,
    };
  }
  if (item.travado) {
    return {
      sucesso: false,
      mensagem: 'Destrave o item antes de desmontar.',
      poGanho: 0,
    };
  }

  const poGanho = PO_RUNICO_POR_RARIDADE[item.raridade] ?? 2;
  removerItemMochila(personagem, itemUid, 1);
  adicionarItemMochila(personagem, 'po-runico', poGanho);

  return {
    sucesso: true,
    mensagem: `${item.nome} desmontado (+${poGanho}x Pó Rúnico).`,
    poGanho,
  };
}

export function engastarRuna(
  personagem: Personagem,
  itemUid: number,
  runaId: string,
  palavrasDescobertas?: string[]
): { sucesso: boolean; mensagem: string; palavraAtivada?: string } {
  const item = encontrarItemEquipamento(personagem, itemUid);
  if (!item || item.categoria !== 'equipamento') {
    return { sucesso: false, mensagem: 'Equipamento inválido.' };
  }

  const runa = buscarRunaPorId(runaId);
  if (!runa) {
    return { sucesso: false, mensagem: 'Runa inválida.' };
  }

  const slotsMax = item.slotsRuna ?? 0;
  const runasAtuais = item.runas ?? [];
  if (runasAtuais.length >= slotsMax) {
    return {
      sucesso: false,
      mensagem: 'Este equipamento não possui slots de runa livres.',
    };
  }

  const def = buscarDefinicaoItem(item.itemId);
  const slotEquip = slotRunaDoEquipamento(def?.slotEquipamento);
  if (!slotEquip || !runa.slotsPermitidos.includes(slotEquip)) {
    return {
      sucesso: false,
      mensagem: `${runa.nome} não pode ser engastada neste tipo de equipamento.`,
    };
  }

  if (contarItemPorId(personagem, runaId) < 1) {
    return {
      sucesso: false,
      mensagem: `Você não possui ${runa.nome} na mochila.`,
    };
  }

  consumirItemPorId(personagem, runaId, 1);
  if (!item.runas) item.runas = [];
  item.runas.push(runaId);

  const palavras = detectarPalavrasRunicasNoItem(item.runas);
  let palavraAtivada: string | undefined;
  for (const p of palavras) {
    palavraAtivada = p.nome;
    if (palavrasDescobertas && !palavrasDescobertas.includes(p.id)) {
      palavrasDescobertas.push(p.id);
    }
  }

  return {
    sucesso: true,
    palavraAtivada,
    mensagem: palavraAtivada
      ? `${runa.nome} engastada! Palavra Rúnica ativada: ${palavraAtivada}!`
      : `${runa.nome} engastada com sucesso em ${item.nome}!`,
  };
}

export function removerRuna(
  personagem: Personagem,
  itemUid: number,
  indiceRuna: number,
  usarMartelo = false,
  rng: () => number = Math.random
): { sucesso: boolean; mensagem: string; quebrou: boolean } {
  const item = encontrarItemEquipamento(personagem, itemUid);
  if (!item || !item.runas || indiceRuna < 0 || indiceRuna >= item.runas.length) {
    return {
      sucesso: false,
      mensagem: 'Runa não encontrada neste equipamento.',
      quebrou: false,
    };
  }

  const runaId = item.runas[indiceRuna];
  const runa = buscarRunaPorId(runaId);
  const custo = CUSTO_REMOCAO_RUNA[runa?.tier ?? 'menor'];

  if (personagem.coroas < custo) {
    return {
      sucesso: false,
      mensagem: `Remover esta runa custa ${custo} Coroas.`,
      quebrou: false,
    };
  }

  if (usarMartelo) {
    if (contarItemPorId(personagem, 'martelo-artesao') < 1) {
      return {
        sucesso: false,
        mensagem: 'Você não possui Martelo do Artesão na mochila.',
        quebrou: false,
      };
    }
    consumirItemPorId(personagem, 'martelo-artesao', 1);
  }

  personagem.coroas -= custo;
  item.runas.splice(indiceRuna, 1);

  const quebrou = !usarMartelo && rng() < 0.5;
  if (quebrou) {
    return {
      sucesso: true,
      quebrou: true,
      mensagem: `${runa?.nome ?? runaId} quebrou durante a remoção! (-${custo} Coroas)`,
    };
  }

  adicionarItemMochila(personagem, runaId, 1);
  return {
    sucesso: true,
    quebrou: false,
    mensagem: `${runa?.nome ?? runaId} removida com segurança! (-${custo} Coroas)`,
  };
}

export interface BonusRunasTotais {
  ataque: number;
  defesa: number;
  critico: number;
  rouboVidaPercent: number;
  bonusXpPercent: number;
  bonusDropPercent: number;
  atributos: Record<
    'forca' | 'agilidade' | 'vitalidade' | 'inteligencia' | 'destreza' | 'sorte',
    number
  >;
}

export function somarBonusRunasEquipamentos(
  personagem: Personagem
): BonusRunasTotais {
  const total: BonusRunasTotais = {
    ataque: 0,
    defesa: 0,
    critico: 0,
    rouboVidaPercent: 0,
    bonusXpPercent: 0,
    bonusDropPercent: 0,
    atributos: {
      forca: 0,
      agilidade: 0,
      vitalidade: 0,
      inteligencia: 0,
      destreza: 0,
      sorte: 0,
    },
  };

  const aplicarEfeito = (ef: EfeitoRuna) => {
    if (ef.ataqueBonus) total.ataque += ef.ataqueBonus;
    if (ef.defesaBonus) total.defesa += ef.defesaBonus;
    if (ef.critico) total.critico += ef.critico;
    if (ef.rouboVidaPercent) total.rouboVidaPercent += ef.rouboVidaPercent;
    if (ef.bonusXpPercent) total.bonusXpPercent += ef.bonusXpPercent;
    if (ef.bonusDropPercent) total.bonusDropPercent += ef.bonusDropPercent;
    if (ef.atributo && ef.valorAtributo) {
      total.atributos[ef.atributo] += ef.valorAtributo;
    }
  };

  for (const eq of Object.values(personagem.equipamentos ?? {})) {
    if (!eq || !eq.runas || eq.runas.length === 0) continue;
    for (const rid of eq.runas) {
      const r = buscarRunaPorId(rid);
      if (r) aplicarEfeito(r.efeito);
    }
    for (const pw of detectarPalavrasRunicasNoItem(eq.runas)) {
      aplicarEfeito(pw.efeito);
    }
  }

  return total;
}
