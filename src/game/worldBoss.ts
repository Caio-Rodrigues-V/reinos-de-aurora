import { calcularEstatisticas } from './formulas';
import type { Personagem } from './types';

export interface DefinicaoChefeMundo {
  id: string;
  nome: string;
  mapaId: string;
  spriteId: string;
  hpMax: number;
  horaBrasilia: 12 | 19 | 22;
}

export interface EstadoChefeMundo {
  id: string;
  nome: string;
  mapaId: string;
  spriteId: string;
  hpAtual: number;
  hpMax: number;
  vivo: boolean;
  participantes: number;
  danoPorJogador: Record<string, number>;
  ultimoGolpeNick?: string | null;
}

export const CHEFES_DE_MUNDO: DefinicaoChefeMundo[] = [
  {
    id: 'wb-sapo-ancestral',
    nome: 'Sapo Ancestral',
    mapaId: 'pantano-de-cinza',
    spriteId: 'chefe-sapo-abissal',
    hpMax: 650_000,
    horaBrasilia: 12,
  },
  {
    id: 'wb-samurai-gigante',
    nome: 'Samurai Gélido',
    mapaId: 'tundra-gelida',
    spriteId: 'chefe-samurai-gelido',
    hpMax: 1_200_000,
    horaBrasilia: 19,
  },
  {
    id: 'wb-dragao-verde',
    nome: 'Dragão Verde',
    mapaId: 'trono-do-dragao',
    spriteId: 'chefe-dragao-verde',
    hpMax: 2_500_000,
    horaBrasilia: 22,
  },
];

export const HORARIOS_CHEFES_MUNDO_BRT = [12, 19, 22] as const;

export function proximoHorarioChefeMundo(agoraMs = Date.now()): {
  chefe: DefinicaoChefeMundo;
  minutosRestantes: number;
  ativoAgora: boolean;
} {
  const brMs = agoraMs - 3 * 3600_000;
  const d = new Date(brMs);
  const minAtual = d.getUTCHours() * 60 + d.getUTCMinutes();

  for (const ch of CHEFES_DE_MUNDO) {
    const alvoMin = ch.horaBrasilia * 60;
    if (minAtual >= alvoMin && minAtual < alvoMin + 30) {
      return { chefe: ch, minutosRestantes: 0, ativoAgora: true };
    }
    if (minAtual < alvoMin) {
      return { chefe: ch, minutosRestantes: alvoMin - minAtual, ativoAgora: false };
    }
  }
  const primeiro = CHEFES_DE_MUNDO[0];
  return {
    chefe: primeiro,
    minutosRestantes: 24 * 60 - minAtual + primeiro.horaBrasilia * 60,
    ativoAgora: false,
  };
}

export function validarDanoChefeMundo(
  personagem: Personagem,
  danoReportado: number
): number {
  const stats = calcularEstatisticas(personagem);
  const tetoPlausivel = Math.max(50, Math.floor((stats.ataqueFisico + stats.ataqueMagico) * 5));
  return Math.max(0, Math.min(tetoPlausivel, Math.floor(danoReportado)));
}

export function calcularRecompensaChefeMundo(
  danoJogador: number,
  hpMax: number,
  posicaoRanking: number,
  ehUltimoGolpe: boolean
): {
  qualificado: boolean;
  coroas: number;
  selos: number;
  bauMelhor: boolean;
  tituloSemana?: string;
} {
  const pct = danoJogador / Math.max(1, hpMax);
  if (pct < 0.01) {
    return { qualificado: false, coroas: 0, selos: 0, bauMelhor: false };
  }
  const bauMelhor = posicaoRanking >= 1 && posicaoRanking <= 3;
  return {
    qualificado: true,
    coroas: bauMelhor ? 15000 : 5000,
    selos: bauMelhor ? 12 : 4,
    bauMelhor,
    tituloSemana: ehUltimoGolpe ? 'Matador do Mundo' : undefined,
  };
}
