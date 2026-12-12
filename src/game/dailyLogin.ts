import { dataChaveSaoPaulo } from './contracts';
import { adicionarItemMochila } from './inventory';
import type { Personagem } from './types';

export interface EstadoLoginDiario {
  diaAtual: number; // 1..7
  ultimaData: string; // YYYY-MM-DD (Brasília)
  resgatadoHoje: boolean;
}

export interface RecompensaLoginDia {
  dia: number;
  titulo: string;
  coroas?: number;
  selos?: number;
  itemId?: string;
  itemQtd?: number;
  buffXpMin?: number;
}

export const RECOMPENSAS_LOGIN_7_DIAS: RecompensaLoginDia[] = [
  { dia: 1, titulo: '100 Coroas', coroas: 100 },
  { dia: 2, titulo: '5x Poção Média de HP', itemId: 'pocao-hp-media', itemQtd: 5 },
  { dia: 3, titulo: '300 Coroas', coroas: 300 },
  { dia: 4, titulo: '1 Selo de Caça', selos: 1 },
  {
    dia: 5,
    titulo: '600 Coroas + 3x Poção Grande de HP',
    coroas: 600,
    itemId: 'pocao-hp-grande',
    itemQtd: 3,
  },
  { dia: 6, titulo: '2 Selos de Caça', selos: 2 },
  {
    dia: 7,
    titulo: 'Pergaminho +50% XP (30m) + 1.500 Coroas',
    coroas: 1500,
    buffXpMin: 30,
  },
];

function diffDiasCalendario(anterior: string, atual: string): number {
  const t1 = Date.parse(`${anterior}T00:00:00Z`);
  const t2 = Date.parse(`${atual}T00:00:00Z`);
  if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 0;
  return Math.round((t2 - t1) / 86400000);
}

export function atualizarEstadoLoginDiario(
  atual: EstadoLoginDiario | undefined,
  agoraMs = Date.now()
): EstadoLoginDiario {
  const hoje = dataChaveSaoPaulo(agoraMs);
  if (!atual || !atual.ultimaData) {
    return { diaAtual: 1, ultimaData: hoje, resgatadoHoje: false };
  }
  if (atual.ultimaData === hoje) {
    return atual;
  }
  const diff = diffDiasCalendario(atual.ultimaData, hoje);
  // Se pular 2 dias (diff >= 3, ou seja, 2 dias inteiros sem logar), zera para dia 1
  if (diff >= 3) {
    return { diaAtual: 1, ultimaData: hoje, resgatadoHoje: false };
  }
  const proxDia = atual.resgatadoHoje
    ? (atual.diaAtual % 7) + 1
    : atual.diaAtual;
  return { diaAtual: proxDia, ultimaData: hoje, resgatadoHoje: false };
}

export function resgatarLoginDiario(
  personagem: Personagem,
  estado: EstadoLoginDiario,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  if (estado.resgatadoHoje) {
    return { sucesso: false, mensagem: 'Recompensa de hoje já resgatada.' };
  }
  const rec =
    RECOMPENSAS_LOGIN_7_DIAS.find((r) => r.dia === estado.diaAtual) ??
    RECOMPENSAS_LOGIN_7_DIAS[0];

  if (rec.itemId && rec.itemQtd) {
    const add = adicionarItemMochila(personagem, rec.itemId, rec.itemQtd);
    if (!add.sucesso) return add;
  }
  if (rec.coroas) personagem.coroas += rec.coroas;
  if (rec.selos) personagem.selosCaca = (personagem.selosCaca ?? 0) + rec.selos;
  if (rec.buffXpMin) {
    personagem.buffsTemporarios = personagem.buffsTemporarios ?? {};
    const base = Math.max(agoraMs, personagem.buffsTemporarios.xpAteMs ?? 0);
    personagem.buffsTemporarios.xpAteMs = base + rec.buffXpMin * 60 * 1000;
  }

  estado.resgatadoHoje = true;
  return {
    sucesso: true,
    mensagem: `Dia ${rec.dia}/7 resgatado: ${rec.titulo}!`,
  };
}
