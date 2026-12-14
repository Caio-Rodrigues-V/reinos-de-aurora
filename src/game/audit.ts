import { buscarMapaPorId } from './data/maps';
import type { ResumoSincronizacao } from './actions';

export type AcaoAuditavel =
  | 'compra'
  | 'venda'
  | 'refino'
  | 'troca'
  | 'mercado'
  | 'renascer'
  | 'drop_raro'
  | 'login'
  | 'email';

export function mapearAcaoParaAuditoria(tipoAcao: string): AcaoAuditavel | null {
  if (tipoAcao === 'comprar') return 'compra';
  if (tipoAcao === 'vender' || tipoAcao === 'vender_materiais') return 'venda';
  if (tipoAcao === 'refinar') return 'refino';
  if (tipoAcao === 'renascer') return 'renascer';
  if (tipoAcao === 'troca') return 'troca';
  if (tipoAcao === 'mercado') return 'mercado';
  return null;
}

export function verificarLimiteAcoes(
  timestampsMs: number[],
  agoraMs: number,
  maxPorSegundo = 10
): { permitido: boolean; timestampsRecentes: number[] } {
  const recentes = timestampsMs.filter((t) => agoraMs - t < 1000);
  if (recentes.length >= maxPorSegundo) {
    return { permitido: false, timestampsRecentes: recentes };
  }
  return { permitido: true, timestampsRecentes: [...recentes, agoraMs] };
}

export function detectarIntervalosRegulares(
  intervalosMs: number[],
  minAmostras = 12,
  desvioMaximoMs = 120
): boolean {
  if (intervalosMs.length < minAmostras) return false;
  const media =
    intervalosMs.reduce((s, v) => s + v, 0) / Math.max(1, intervalosMs.length);
  const variancia =
    intervalosMs.reduce((s, v) => s + (v - media) ** 2, 0) /
    Math.max(1, intervalosMs.length);
  return Math.sqrt(variancia) <= desvioMaximoMs;
}

export function detectarSuspeitaAuditoria(params: {
  resumo?: ResumoSincronizacao;
  xpGanhoNoPeriodo?: number;
  coroasSemOrigem?: number;
  intervaloMercadoMs?: number;
  intervalosSyncMs?: number[];
}): { suspeito: boolean; motivos: string[] } {
  const motivos: string[] = [];

  if (params.resumo && typeof params.xpGanhoNoPeriodo === 'number') {
    const mapa = buscarMapaPorId(params.resumo.mapaId);
    const maxXpMonstro = Math.max(
      1,
      ...mapa.monstros.map((m) => m.xpBase)
    );
    // Máximo plausível ~30 abates/minuto * 2x teto de alerta
    const maxXpHora = maxXpMonstro * 1800;
    const horas = Math.max(1 / 60, params.resumo.duracaoSeg / 3600);
    const xpPorHora = params.xpGanhoNoPeriodo / horas;
    if (xpPorHora > maxXpHora * 2) {
      motivos.push(
        `XP/h acima de 2x o máximo do mapa (${Math.round(xpPorHora)} vs ${maxXpHora})`
      );
    }
  }

  if (
    typeof params.intervaloMercadoMs === 'number' &&
    params.intervaloMercadoMs >= 0 &&
    params.intervaloMercadoMs < 200
  ) {
    motivos.push(`Ação de mercado em ${params.intervaloMercadoMs}ms (< 200ms)`);
  }

  if (typeof params.coroasSemOrigem === 'number' && params.coroasSemOrigem > 0) {
    motivos.push(`Coroas sem origem detectadas (+${params.coroasSemOrigem})`);
  }

  if (
    params.intervalosSyncMs &&
    detectarIntervalosRegulares(params.intervalosSyncMs)
  ) {
    motivos.push('Sincronizações com intervalos artificialmente regulares');
  }

  return {
    suspeito: motivos.length > 0,
    motivos,
  };
}
