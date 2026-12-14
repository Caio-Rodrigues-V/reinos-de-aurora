import { adicionarItemMochila } from './inventory';
import { RUNAS } from './data/runas';
import { proximoRng } from './rng';
import type { Personagem } from './types';

export interface EntradaRankingRaide {
  nome: string;
  membros: number;
  tempoSeg: number;
  semanaIso: string;
}

export interface EstadoRaideSemanal {
  semanaIso: string;
  bauSemanalResgatado: boolean;
  rankingSemanal: EntradaRankingRaide[];
}

export const ITENS_SET_RAIDE_ECLIPSE = [
  'elmo-eclipse-raid',
  'armadura-eclipse-raid',
  'capa-eclipse-raid',
  'bota-eclipse-raid',
] as const;

export const RAIDE_COLOSSO_ECLIPSE = {
  id: 'colosso-do-eclipse',
  nome: 'Colosso do Eclipse',
  nivelMinimo: 80,
  hpBase: 180000,
  ataqueBase: 680,
  defesaBase: 140,
} as const;

export function obterSemanaBrasiliaIso(agoraMs = Date.now()): string {
  const spStr = new Date(agoraMs).toLocaleString('en-US', {
    timeZone: 'America/Sao_Paulo',
  });
  const d = new Date(spStr);
  const diaSemana = d.getDay(); // 0=Dom, 1=Seg
  const diffSeg = diaSemana === 0 ? -6 : 1 - diaSemana;
  d.setDate(d.getDate() + diffSeg);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function criarEstadoRaidePadrao(agoraMs = Date.now()): EstadoRaideSemanal {
  return {
    semanaIso: obterSemanaBrasiliaIso(agoraMs),
    bauSemanalResgatado: false,
    rankingSemanal: [],
  };
}

export function garantirSemanaRaide(
  estado: EstadoRaideSemanal,
  agoraMs = Date.now()
): void {
  const atual = obterSemanaBrasiliaIso(agoraMs);
  if (estado.semanaIso !== atual) {
    estado.semanaIso = atual;
    estado.bauSemanalResgatado = false;
    estado.rankingSemanal = [];
  }
}

export function concluirRaideSemanal(
  personagem: Personagem,
  estado: EstadoRaideSemanal,
  tempoSeg: number,
  membros: number,
  seed: number,
  agoraMs = Date.now()
): { recompensas: string[]; proximaSeed: number } {
  garantirSemanaRaide(estado, agoraMs);
  const recompensas: string[] = [];
  let curSeed = seed;

  if (!estado.bauSemanalResgatado) {
    estado.bauSemanalResgatado = true;
    const r = proximoRng(curSeed);
    curSeed = r.proximaSeed;
    const idx = Math.floor(r.valor * ITENS_SET_RAIDE_ECLIPSE.length);
    const itemId = ITENS_SET_RAIDE_ECLIPSE[idx] ?? ITENS_SET_RAIDE_ECLIPSE[0];
    adicionarItemMochila(personagem, itemId, 1);
    recompensas.push(`Baú Semanal: +1 ${itemId}`);
  } else {
    adicionarItemMochila(personagem, 'fragmento-stelar-puro', 2);
    recompensas.push('+2 Fragmento Estelar Puro');
  }

  const ancestrais = RUNAS.filter((r) => r.tier === 'ancestral');
  if (ancestrais.length > 0) {
    const rRuna = proximoRng(curSeed);
    curSeed = rRuna.proximaSeed;
    const runa =
      ancestrais[Math.floor(rRuna.valor * ancestrais.length) % ancestrais.length];
    if (runa) {
      adicionarItemMochila(personagem, runa.id, 1);
      recompensas.push(`+1 ${runa.nome}`);
    }
  }

  personagem.coroas += 15000;
  recompensas.push('+15.000 Coroas');

  estado.rankingSemanal.push({
    nome: personagem.nome,
    membros: Math.min(6, Math.max(1, membros)),
    tempoSeg,
    semanaIso: estado.semanaIso,
  });
  estado.rankingSemanal.sort((a, b) => a.tempoSeg - b.tempoSeg);
  estado.rankingSemanal = estado.rankingSemanal.slice(0, 10);

  return { recompensas, proximaSeed: curSeed };
}
