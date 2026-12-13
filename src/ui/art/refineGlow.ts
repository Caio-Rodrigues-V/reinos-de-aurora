export type TierBrilhoRefino =
  | 'nenhum'
  | 'branco'
  | 'azul'
  | 'dourado'
  | 'arco_iris';

export function obterTierRefino(nivelRefino = 0): TierBrilhoRefino {
  if (nivelRefino >= 10) return 'arco_iris';
  if (nivelRefino >= 9) return 'dourado';
  if (nivelRefino >= 7) return 'azul';
  if (nivelRefino >= 4) return 'branco';
  return 'nenhum';
}

export function classeCssRefino(nivelRefino = 0): string {
  if (nivelRefino >= 10) return 'refino-arcoiris';
  if (nivelRefino >= 9) return 'refino-dourado';
  if (nivelRefino >= 7) return 'refino-azul';
  return '';
}

export function formatarNomeRefinado(nome: string, nivelRefino = 0): string {
  return nivelRefino > 0 ? `+${nivelRefino} ${nome}` : nome;
}

const glowCache = new Map<string, HTMLCanvasElement>();

function obterSpriteGlow(corHex: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = glowCache.get(corHex);
  if (cached) return cached;

  const size = 16; // quarto de resolução, escalado barato no drawImage
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const gctx = off.getContext('2d');
  if (!gctx) return null;

  const grad = gctx.createRadialGradient(8, 8, 1, 8, 8, 8);
  grad.addColorStop(0, `${corHex}e6`);
  grad.addColorStop(0.5, `${corHex}73`);
  grad.addColorStop(1, `${corHex}00`);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);

  glowCache.set(corHex, off);
  return off;
}

export function desenharBrilhoRefino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  raio: number,
  nivelRefino: number,
  tempoMs: number
): void {
  const tier = obterTierRefino(nivelRefino);
  if (tier === 'nenhum') return;

  const pulso = 0.55 + 0.25 * Math.sin(tempoMs / 240);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (tier === 'branco') {
    const sp = obterSpriteGlow('#ffffff');
    if (sp) {
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(tempoMs / 320);
      ctx.drawImage(sp, cx - raio, cy - raio, raio * 2, raio * 2);
    }
  } else if (tier === 'azul') {
    const sp = obterSpriteGlow('#5fd3f5');
    if (sp) {
      ctx.globalAlpha = pulso * 0.85;
      ctx.drawImage(sp, cx - raio, cy - raio, raio * 2, raio * 2);
    }
  } else if (tier === 'dourado') {
    const sp = obterSpriteGlow('#ffd75e');
    if (sp) {
      ctx.globalAlpha = pulso;
      ctx.drawImage(sp, cx - raio * 1.1, cy - raio * 1.1, raio * 2.2, raio * 2.2);
    }
    ctx.fillStyle = '#fff1a8';
    for (let i = 0; i < 4; i += 1) {
      const ang = tempoMs / 360 + (i * Math.PI) / 2;
      const sx = cx + Math.cos(ang) * (raio * 0.62);
      const sy = cy + Math.sin(ang) * (raio * 0.45);
      ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2);
    }
  } else {
    const coresArco = ['#ff6b6b', '#ffd75e', '#5fae4f', '#5fd3f5', '#b97cff'];
    const idx = Math.floor(tempoMs / 160) % coresArco.length;
    const sp = obterSpriteGlow(coresArco[idx]);
    if (sp) {
      ctx.globalAlpha = 0.8 + 0.2 * Math.sin(tempoMs / 180);
      ctx.drawImage(sp, cx - raio * 1.25, cy - raio * 1.25, raio * 2.5, raio * 2.5);
    }
    for (let i = 0; i < 6; i += 1) {
      const ang = tempoMs / 240 + (i * Math.PI * 2) / 6;
      const sx = cx + Math.cos(ang) * (raio * 0.72);
      const sy = cy + Math.sin(ang) * (raio * 0.54);
      ctx.fillStyle = coresArco[(idx + i) % coresArco.length];
      ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2);
    }
  }

  ctx.restore();
}
