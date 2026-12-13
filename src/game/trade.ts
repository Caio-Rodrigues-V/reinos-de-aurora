import type { SaveJogo } from './save';
import type { ItemNaMochila } from './types';

export const MAX_ITENS_TROCA = 8;

export interface LadoTroca {
  nick: string;
  itens: ItemNaMochila[];
  coroas: number;
  travado: boolean;
  confirmado: boolean;
}

export interface EstadoTrocaDireta {
  id: string;
  mapaId: string;
  ladoA: LadoTroca;
  ladoB: LadoTroca;
  concluida: boolean;
}

export function itemPodeSerTrocado(item: ItemNaMochila): boolean {
  if (item.travado) return false;
  if (item.itemId.startsWith('missao-') || item.itemId.startsWith('prova-')) {
    return false;
  }
  return true;
}

export function criarTrocaDireta(
  nickA: string,
  nickB: string,
  mapaId: string
): EstadoTrocaDireta {
  return {
    id: `trd-${Date.now()}`,
    mapaId,
    ladoA: { nick: nickA, itens: [], coroas: 0, travado: false, confirmado: false },
    ladoB: { nick: nickB, itens: [], coroas: 0, travado: false, confirmado: false },
    concluida: false,
  };
}

function destravarAmbos(troca: EstadoTrocaDireta): void {
  troca.ladoA.travado = false;
  troca.ladoB.travado = false;
  troca.ladoA.confirmado = false;
  troca.ladoB.confirmado = false;
}

export function adicionarItemTroca(
  troca: EstadoTrocaDireta,
  lado: 'A' | 'B',
  item: ItemNaMochila
): { sucesso: boolean; mensagem: string } {
  if (!itemPodeSerTrocado(item)) {
    return {
      sucesso: false,
      mensagem: 'Itens travados ou de missão não podem ser trocados.',
    };
  }
  const alvo = lado === 'A' ? troca.ladoA : troca.ladoB;
  if (alvo.itens.length >= MAX_ITENS_TROCA) {
    return { sucesso: false, mensagem: 'Máximo de 8 itens por troca.' };
  }
  if (alvo.itens.some((i) => i.uid === item.uid)) {
    return { sucesso: false, mensagem: 'Este item já está na troca.' };
  }
  alvo.itens.push(item);
  destravarAmbos(troca);
  return { sucesso: true, mensagem: `${item.nome} adicionado à troca.` };
}

export function removerItemTroca(
  troca: EstadoTrocaDireta,
  lado: 'A' | 'B',
  uid: number
): void {
  const alvo = lado === 'A' ? troca.ladoA : troca.ladoB;
  alvo.itens = alvo.itens.filter((i) => i.uid !== uid);
  destravarAmbos(troca);
}

export function definirCoroasTroca(
  troca: EstadoTrocaDireta,
  lado: 'A' | 'B',
  coroas: number
): void {
  const alvo = lado === 'A' ? troca.ladoA : troca.ladoB;
  alvo.coroas = Math.max(0, Math.floor(coroas));
  destravarAmbos(troca);
}

export function confirmarTrocaLado(
  troca: EstadoTrocaDireta,
  lado: 'A' | 'B'
): { sucesso: boolean; mensagem: string } {
  if (!troca.ladoA.travado || !troca.ladoB.travado) {
    return {
      sucesso: false,
      mensagem: 'Ambos os jogadores precisam clicar em Travar antes de Confirmar.',
    };
  }
  if (lado === 'A') troca.ladoA.confirmado = true;
  else troca.ladoB.confirmado = true;
  return { sucesso: true, mensagem: 'Troca confirmada.' };
}

export function executarTrocaDireta(
  saveA: SaveJogo,
  saveB: SaveJogo,
  troca: EstadoTrocaDireta
): { sucesso: boolean; mensagem: string } {
  if (!troca.ladoA.travado || !troca.ladoB.travado) {
    return { sucesso: false, mensagem: 'Troca precisa estar travada pelos dois.' };
  }
  if (!troca.ladoA.confirmado || !troca.ladoB.confirmado) {
    return { sucesso: false, mensagem: 'Aguardando confirmação dos dois lados.' };
  }
  if (saveA.personagem.coroas < troca.ladoA.coroas) {
    return { sucesso: false, mensagem: `${saveA.personagem.nome} não tem Coroas suficientes.` };
  }
  if (saveB.personagem.coroas < troca.ladoB.coroas) {
    return { sucesso: false, mensagem: `${saveB.personagem.nome} não tem Coroas suficientes.` };
  }

  for (const it of troca.ladoA.itens) {
    if (!itemPodeSerTrocado(it) || !saveA.personagem.mochila.some((m) => m.uid === it.uid)) {
      return { sucesso: false, mensagem: `Item inválido em ${saveA.personagem.nome}.` };
    }
  }
  for (const it of troca.ladoB.itens) {
    if (!itemPodeSerTrocado(it) || !saveB.personagem.mochila.some((m) => m.uid === it.uid)) {
      return { sucesso: false, mensagem: `Item inválido em ${saveB.personagem.nome}.` };
    }
  }

  const uidsA = new Set(troca.ladoA.itens.map((i) => i.uid));
  const uidsB = new Set(troca.ladoB.itens.map((i) => i.uid));
  saveA.personagem.mochila = [
    ...saveA.personagem.mochila.filter((i) => !uidsA.has(i.uid)),
    ...troca.ladoB.itens.map((i) => ({ ...i })),
  ];
  saveB.personagem.mochila = [
    ...saveB.personagem.mochila.filter((i) => !uidsB.has(i.uid)),
    ...troca.ladoA.itens.map((i) => ({ ...i })),
  ];
  saveA.personagem.coroas = saveA.personagem.coroas - troca.ladoA.coroas + troca.ladoB.coroas;
  saveB.personagem.coroas = saveB.personagem.coroas - troca.ladoB.coroas + troca.ladoA.coroas;
  troca.concluida = true;
  return { sucesso: true, mensagem: 'Troca concluída com sucesso!' };
}
