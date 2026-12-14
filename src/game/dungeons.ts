import {
  MASMORRAS,
  buscarMasmorraPorId,
  calcularNotaMasmorra,
  multiplicadorNotaMasmorra,
  type DefinicaoMasmorra,
  type EstadoMasmorras,
  type NotaMasmorra,
} from './data/dungeons';
import { adicionarItemMochila, consumirItemPorId, contarItemPorId } from './inventory';
import { RUNAS } from './data/runas';
import { obterDiaBrasiliaIso } from './tower';
import type { Personagem } from './types';

export function criarEstadoMasmorrasPadrao(agoraMs = Date.now()): EstadoMasmorras {
  return {
    diaIso: obterDiaBrasiliaIso(agoraMs),
    entradasGratisUsadas: 0,
    recordes: {},
  };
}

export function garantirDiaMasmorras(
  estado: EstadoMasmorras,
  agoraMs = Date.now()
): void {
  const hoje = obterDiaBrasiliaIso(agoraMs);
  if (estado.diaIso !== hoje) {
    estado.diaIso = hoje;
    estado.entradasGratisUsadas = 0;
  }
}

export function limiteEntradasGratisMasmorra(isVip: boolean): number {
  return isVip ? 5 : 3;
}

export function comprarChaveMasmorraComSelos(
  personagem: Personagem,
  masmorraId: string
): { sucesso: boolean; mensagem: string } {
  const def = buscarMasmorraPorId(masmorraId);
  if (!def) return { sucesso: false, mensagem: 'Masmorra inválida.' };
  const selos = personagem.selosCaca ?? 0;
  if (selos < def.custoSelosChave) {
    return {
      sucesso: false,
      mensagem: `Precisa de ${def.custoSelosChave} Selos de Caça.`,
    };
  }
  personagem.selosCaca = selos - def.custoSelosChave;
  adicionarItemMochila(personagem, def.chaveItemId, 1);
  return {
    sucesso: true,
    mensagem: `Comprou 1 chave de ${def.nome} por ${def.custoSelosChave} Selos.`,
  };
}

export function tentarIniciarMasmorra(
  personagem: Personagem,
  estadoMasmorras: EstadoMasmorras,
  masmorraId: string,
  isVip: boolean,
  membrosGrupo = 1,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string; def?: DefinicaoMasmorra } {
  garantirDiaMasmorras(estadoMasmorras, agoraMs);
  const def = buscarMasmorraPorId(masmorraId);
  if (!def) return { sucesso: false, mensagem: 'Masmorra não encontrada.' };
  if (personagem.nivelBase < def.nivelMinimo) {
    return {
      sucesso: false,
      mensagem: `Exige Nível Base ${def.nivelMinimo}.`,
    };
  }
  if (membrosGrupo > 4) {
    return {
      sucesso: false,
      mensagem: 'Máximo de 4 jogadores do grupo por masmorra.',
    };
  }

  const limite = limiteEntradasGratisMasmorra(isVip);
  const temGratis = estadoMasmorras.entradasGratisUsadas < limite;
  const qtdChave = contarItemPorId(personagem, def.chaveItemId);

  if (!temGratis && qtdChave <= 0) {
    return {
      sucesso: false,
      mensagem: 'Sem entradas grátis hoje e sem chave da masmorra.',
    };
  }

  if (temGratis) {
    estadoMasmorras.entradasGratisUsadas += 1;
  } else {
    consumirItemPorId(personagem, def.chaveItemId, 1);
  }

  return {
    sucesso: true,
    mensagem: `Entrou em ${def.nome} (Sala 1/3)!`,
    def,
  };
}

const PESO_NOTA: Record<NotaMasmorra, number> = { S: 4, A: 3, B: 2, C: 1 };

export function concederBauMasmorra(
  personagem: Personagem,
  estadoMasmorras: EstadoMasmorras,
  masmorraId: string,
  tempoSeg: number,
  morreu: boolean,
  membrosGrupo = 1
): { nota: NotaMasmorra; recompensas: string[] } {
  const def = buscarMasmorraPorId(masmorraId) ?? MASMORRAS[0];
  const nota = calcularNotaMasmorra(tempoSeg, morreu);
  const mult = multiplicadorNotaMasmorra(nota);
  const coroas = Math.floor(def.recompensaCoroasBase * mult);
  const qtdMat = Math.max(
    1,
    Math.round((nota === 'S' ? 5 : nota === 'A' ? 3 : nota === 'B' ? 2 : 1) * (1 + (Math.min(4, membrosGrupo) - 1) * 0.2))
  );

  personagem.coroas += coroas;
  adicionarItemMochila(personagem, def.materialExclusivoId, qtdMat);

  if (nota === 'S' || nota === 'A') {
    const maiores = RUNAS.filter((r) => r.tier === 'maior');
    const runa = maiores[(coroas + qtdMat) % maiores.length];
    if (runa) adicionarItemMochila(personagem, runa.id, 1);
  }

  const prev = estadoMasmorras.recordes[def.id];
  if (
    !prev ||
    PESO_NOTA[nota] > PESO_NOTA[prev.melhorNota] ||
    (nota === prev.melhorNota && tempoSeg < prev.melhorTempoSeg)
  ) {
    estadoMasmorras.recordes[def.id] = {
      melhorNota: nota,
      melhorTempoSeg: tempoSeg,
    };
  }

  return {
    nota,
    recompensas: [`+${coroas} Coroas`, `+${qtdMat}x material exclusivo`],
  };
}

export function chaveMasmorraParaMapa(mapaId: string): string | null {
  const m = MASMORRAS.find((d) => d.mapaReferenciaId === mapaId);
  return m?.chaveItemId ?? null;
}
