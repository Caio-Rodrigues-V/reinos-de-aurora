import { adicionarItemMochila } from './inventory';
import type { Personagem } from './types';

export interface MensagemCorreio {
  id: string;
  titulo: string;
  mensagem: string;
  coroasAnexas: number;
  selosAnexos: number;
  itemIdAnexo?: string;
  resgatado: boolean;
  criadoEmIso: string;
}

export function recompensaFaixaRanking(posicao: number): {
  coroas: number;
  selos: number;
  faixa: 'Top 1' | 'Top 10' | 'Top 100' | null;
} {
  if (posicao <= 0 || posicao > 100) {
    return { coroas: 0, selos: 0, faixa: null };
  }
  if (posicao === 1) {
    return { coroas: 25000, selos: 30, faixa: 'Top 1' };
  }
  if (posicao <= 10) {
    return { coroas: 10000, selos: 15, faixa: 'Top 10' };
  }
  return { coroas: 2500, selos: 5, faixa: 'Top 100' };
}

export function resgatarMensagemCorreio(
  personagem: Personagem,
  correio: MensagemCorreio[],
  id: string
): { sucesso: boolean; mensagem: string } {
  const msg = correio.find((c) => c.id === id);
  if (!msg) return { sucesso: false, mensagem: 'Mensagem não encontrada.' };
  if (msg.resgatado) return { sucesso: false, mensagem: 'Anexos já resgatados.' };

  if (msg.itemIdAnexo) {
    const add = adicionarItemMochila(personagem, msg.itemIdAnexo, 1);
    if (!add.sucesso) return add;
  }

  personagem.coroas += msg.coroasAnexas;
  personagem.selosCaca = (personagem.selosCaca ?? 0) + msg.selosAnexos;
  msg.resgatado = true;

  return {
    sucesso: true,
    mensagem: `Resgatado: +${msg.coroasAnexas} Coroas e +${msg.selosAnexos} Selos!`,
  };
}
