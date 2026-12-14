import type { EstadoMasmorras } from './data/dungeons';
import { obterSemanaBrasiliaIso } from './raids';
import { rngInteiro } from './rng';

export type DificuldadeEndgame = 'normal' | 'dificil' | 'pesadelo';

export type ModificadorPesadeloId =
  | 'explodem_ao_morrer'
  | 'cura_reduzida_50'
  | 'chefe_enfurece_30';

export interface ModificadorPesadeloDef {
  id: ModificadorPesadeloId;
  nome: string;
  descricao: string;
}

export const MODIFICADORES_PESADELO: ModificadorPesadeloDef[] = [
  {
    id: 'explodem_ao_morrer',
    nome: 'Explosão Mortal',
    descricao: 'Monstros explodem ao morrer causando dano ao jogador.',
  },
  {
    id: 'cura_reduzida_50',
    nome: 'Maldição Sombria',
    descricao: 'Toda cura recebida é reduzida em 50%.',
  },
  {
    id: 'chefe_enfurece_30',
    nome: 'Fúria Final',
    descricao: 'O chefe ganha +40% Ataque quando fica abaixo de 30% de HP.',
  },
];

export const CONFIG_DIFICULDADE: Record<
  DificuldadeEndgame,
  { nome: string; bonusNivel: number; multHp: number; bonusDropPercent: number }
> = {
  normal: { nome: 'Normal', bonusNivel: 0, multHp: 1, bonusDropPercent: 0 },
  dificil: { nome: 'Difícil', bonusNivel: 10, multHp: 2, bonusDropPercent: 50 },
  pesadelo: { nome: 'Pesadelo', bonusNivel: 20, multHp: 4, bonusDropPercent: 100 },
};

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function obterModificadoresPesadeloSemana(
  agoraMs = Date.now()
): ModificadorPesadeloDef[] {
  const sem = obterSemanaBrasiliaIso(agoraMs);
  const pool = [...MODIFICADORES_PESADELO];
  const r = rngInteiro(hashStr(`pesadelo:${sem}`), 0, pool.length - 1);
  const primeiro = pool.splice(r.valor, 1)[0];
  const r2 = rngInteiro(r.proximaSeed, 0, pool.length - 1);
  const segundo = pool[r2.valor];
  return [primeiro, segundo];
}

export function pesadeloLiberado(
  masmorras: EstadoMasmorras | undefined,
  id: string
): boolean {
  const recDificil = masmorras?.recordesPorDificuldade?.dificil?.[id];
  if (recDificil) {
    return recDificil.melhorNota === 'S' || recDificil.melhorNota === 'A';
  }
  const rec = masmorras?.recordes?.[id];
  return rec?.melhorNota === 'S' || rec?.melhorNota === 'A';
}
