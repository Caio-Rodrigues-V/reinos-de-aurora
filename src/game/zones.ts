import { rngInteiro } from './rng';

export type TipoZonaBonus = 'campo_fertil' | 'veio_dourado' | 'zona_abencoada';

export interface ZonaBonusMapa {
  id: string;
  tipo: TipoZonaBonus;
  nome: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bonusXp: number;
  bonusCoroas: number;
  bonusNivel: number;
  multDensidade: number;
  ticksRestantes?: number;
  temporaria?: boolean;
}

export const TICKS_ROTACAO_ZONA_ABENCOADA = 24_000; // 20 minutos a 50ms/tick

function hashMapa(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function criarDefinicaoZona(
  id: string,
  tipo: TipoZonaBonus,
  x: number,
  y: number,
  w: number,
  h: number,
  ticksRestantes?: number,
  temporaria = false
): ZonaBonusMapa {
  if (tipo === 'zona_abencoada') {
    return {
      id,
      tipo,
      nome: 'Zona Abençoada',
      x,
      y,
      w,
      h,
      bonusXp: 1,
      bonusCoroas: 1,
      bonusNivel: 3,
      multDensidade: 3,
      ticksRestantes,
      temporaria,
    };
  }
  if (tipo === 'veio_dourado') {
    return {
      id,
      tipo,
      nome: 'Veio Dourado',
      x,
      y,
      w,
      h,
      bonusXp: 0,
      bonusCoroas: 0.5,
      bonusNivel: 3,
      multDensidade: 1,
      ticksRestantes,
      temporaria,
    };
  }
  return {
    id,
    tipo: 'campo_fertil',
    nome: 'Campo Fértil',
    x,
    y,
    w,
    h,
    bonusXp: 0.5,
    bonusCoroas: 0,
    bonusNivel: 3,
    multDensidade: 1,
    ticksRestantes,
    temporaria,
  };
}

export function gerarZonasBaseMapa(
  mapaId: string,
  mapaLargura = 1024,
  mapaAltura = 576
): ZonaBonusMapa[] {
  let seed = hashMapa(mapaId);
  const w = 192;
  const h = 144;

  const r1x = rngInteiro(seed, 72, Math.max(80, Math.floor(mapaLargura / 2) - w - 32));
  seed = r1x.proximaSeed;
  const r1y = rngInteiro(seed, 72, Math.max(80, mapaAltura - h - 72));
  seed = r1y.proximaSeed;

  const r2x = rngInteiro(
    seed,
    Math.floor(mapaLargura / 2) + 32,
    Math.max(Math.floor(mapaLargura / 2) + 40, mapaLargura - w - 72)
  );
  seed = r2x.proximaSeed;
  const r2y = rngInteiro(seed, 72, Math.max(80, mapaAltura - h - 72));

  return [
    criarDefinicaoZona(`${mapaId}-z1`, 'campo_fertil', r1x.valor, r1y.valor, w, h),
    criarDefinicaoZona(`${mapaId}-z2`, 'veio_dourado', r2x.valor, r2y.valor, w, h),
  ];
}

export function sortearZonaAbencoada(
  seedInicial: number,
  mapaLargura = 1024,
  mapaAltura = 576
): { zona: ZonaBonusMapa; proximaSeed: number } {
  const w = 208;
  const h = 160;
  const rx = rngInteiro(seedInicial, 80, Math.max(88, mapaLargura - w - 80));
  const ry = rngInteiro(rx.proximaSeed, 80, Math.max(88, mapaAltura - h - 80));
  return {
    zona: criarDefinicaoZona(
      `abencoada-${rx.valor}-${ry.valor}`,
      'zona_abencoada',
      rx.valor,
      ry.valor,
      w,
      h,
      TICKS_ROTACAO_ZONA_ABENCOADA,
      false
    ),
    proximaSeed: ry.proximaSeed,
  };
}

export function pontoEmZona(zona: ZonaBonusMapa, x: number, y: number): boolean {
  return x >= zona.x && x <= zona.x + zona.w && y >= zona.y && y <= zona.y + zona.h;
}

export function obterZonaNoPonto(
  zonas: ZonaBonusMapa[] | undefined,
  x: number,
  y: number
): ZonaBonusMapa | null {
  if (!zonas || zonas.length === 0) return null;
  let melhor: ZonaBonusMapa | null = null;
  for (const z of zonas) {
    if (!pontoEmZona(z, x, y)) continue;
    if (!melhor || z.tipo === 'zona_abencoada') {
      melhor = z;
    }
  }
  return melhor;
}

export function nivelEfetivoMonstroNoPonto(
  nivelBase: number,
  x: number,
  y: number,
  zonas?: ZonaBonusMapa[]
): number {
  const z = obterZonaNoPonto(zonas, x, y);
  return z ? nivelBase + z.bonusNivel : nivelBase;
}
