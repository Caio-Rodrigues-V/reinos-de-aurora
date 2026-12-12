/**
 * Deterministic Mulberry32 PRNG for tick-based combat.
 */
export function proximoRng(seed: number): { valor: number; proximaSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const valor = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { valor, proximaSeed: (seed + 0x6d2b79f5) | 0 };
}

export function rngInteiro(
  seed: number,
  minInclusivo: number,
  maxInclusivo: number
): { valor: number; proximaSeed: number } {
  const { valor, proximaSeed } = proximoRng(seed);
  const inteiro =
    minInclusivo + Math.floor(valor * (maxInclusivo - minInclusivo + 1));
  return { valor: inteiro, proximaSeed };
}
