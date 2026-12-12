import { buscarCartaPorId } from './data/cards';
import { buscarDefinicaoItem } from './data/items';
import { calcularHpMaximo, calcularSpMaximo } from './formulas';
import type { ItemNaMochila, Personagem } from './types';

export function registrarCartaObtida(
  personagem: Personagem,
  cartaId: string
): void {
  personagem.cartasLivres[cartaId] =
    (personagem.cartasLivres[cartaId] ?? 0) + 1;
  personagem.albumCartas[cartaId] =
    (personagem.albumCartas[cartaId] ?? 0) + 1;
}

export function encaixarCartaNoEquipamento(
  personagem: Personagem,
  cartaId: string,
  equipamentoUid: number
): { sucesso: boolean; mensagem: string } {
  const qtd = personagem.cartasLivres[cartaId] ?? 0;
  if (qtd <= 0) {
    return { sucesso: false, mensagem: 'Você não possui essa carta disponível.' };
  }

  const carta = buscarCartaPorId(cartaId);
  if (!carta) {
    return { sucesso: false, mensagem: 'Carta inválida.' };
  }

  const item: ItemNaMochila | null | undefined =
    personagem.mochila.find((i) => i.uid === equipamentoUid) ??
    Object.values(personagem.equipamentos).find(
      (e) => e?.uid === equipamentoUid
    );

  if (!item || item.categoria !== 'equipamento') {
    return { sucesso: false, mensagem: 'Equipamento não encontrado.' };
  }

  if (item.cartasEncaixadas.length >= item.slotsCarta) {
    return {
      sucesso: false,
      mensagem: `${item.nome} não possui slots livres de carta.`,
    };
  }

  const defItem = buscarDefinicaoItem(item.itemId);
  if (
    carta.slotPermitido !== 'qualquer' &&
    defItem?.slotEquipamento !== carta.slotPermitido
  ) {
    return {
      sucesso: false,
      mensagem: `${carta.nome} só encaixa em ${carta.slotPermitido}.`,
    };
  }

  personagem.cartasLivres[cartaId] -= 1;
  if (personagem.cartasLivres[cartaId] <= 0) {
    delete personagem.cartasLivres[cartaId];
  }

  // Regra: depois de encaixada, a carta não sai.
  item.cartasEncaixadas.push(carta.id);

  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));

  return {
    sucesso: true,
    mensagem: `${carta.nome} encaixada em ${item.nome} permanentemente!`,
  };
}
