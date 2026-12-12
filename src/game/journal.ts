import { MAPAS } from './data/maps';

export const METAS_DIARIO = [100, 1000, 10000] as const;

export interface BonusDiarioConta {
  ataqueFisico: number;
  ataqueMagico: number;
  hpMaximo: number;
  bonusXpPercent: number;
  metasConcluidas: number;
}

export function registrarAbateDiario(
  diarioAbates: Record<string, number>,
  monstroId: string
): void {
  diarioAbates[monstroId] = (diarioAbates[monstroId] ?? 0) + 1;
}

export function calcularBonusDiario(
  diarioAbates: Record<string, number>
): BonusDiarioConta {
  let metasConcluidas = 0;

  for (const mapa of MAPAS) {
    for (const monstro of mapa.monstros) {
      const abates = diarioAbates[monstro.id] ?? 0;
      for (const meta of METAS_DIARIO) {
        if (abates >= meta) {
          metasConcluidas += 1;
        }
      }
    }
  }

  return {
    ataqueFisico: metasConcluidas * 2,
    ataqueMagico: metasConcluidas * 2,
    hpMaximo: metasConcluidas * 10,
    bonusXpPercent: Math.round(metasConcluidas * 0.5 * 10) / 10,
    metasConcluidas,
  };
}
