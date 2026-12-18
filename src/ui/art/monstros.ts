import { COR_ELEMENTO } from '../../game/data/skills';
import { desenharAtorNinja, type OpcoesDesenhoNinja } from './ninjaArt';

export interface OpcoesDesenhoMonstro extends OpcoesDesenhoNinja {
  isElite?: boolean;
  isChefe?: boolean;
  elemento?: string;
}

const cacheMonstros = new Map<string, HTMLImageElement | null>();
const falhosMonstros = new Set<string>();
let callbackAoCarregarMonstro: (() => void) | undefined;

export function definirCallbackMonstro(cb?: () => void): void {
  callbackAoCarregarMonstro = cb;
}

export function obterUrlSpriteMonstro(id: string): string {
  return `${import.meta.env.BASE_URL}assets/monstros/${id}.png`;
}

export function carregarSpriteMonstro(id: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  if (falhosMonstros.has(id)) return null;

  const existente = cacheMonstros.get(id);
  if (existente === null) return null;
  if (existente) {
    return existente.complete && existente.naturalWidth > 0 ? existente : null;
  }

  const img = new Image();
  img.onload = () => {
    callbackAoCarregarMonstro?.();
  };
  img.onerror = () => {
    falhosMonstros.add(id);
    cacheMonstros.set(id, null);
  };
  img.src = obterUrlSpriteMonstro(id);
  cacheMonstros.set(id, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function ehMonstroVoador(id: string): boolean {
  return /vespa|morcego|coruja|grifo|alma|espirito|olho|cranio/i.test(id);
}

/**
 * Desenha um monstro usando public/assets/monstros/<id>.png com animação procedural.
 * Caso o PNG não exista ou ainda não tenha carregado, faz fallback para desenharAtorNinja.
 */
export function desenharMonstro(
  ctx: CanvasRenderingContext2D,
  op: OpcoesDesenhoMonstro
): boolean {
  const img = carregarSpriteMonstro(op.id);
  if (!img) {
    return desenharAtorNinja(ctx, op);
  }

  const ehChefe = Boolean(op.isChefe || op.id.startsWith('chefe-'));
  const voador = ehMonstroVoador(op.id);
  const escExtra = op.escala ?? 1;

  // Herói tem ~16 px no mundo (~70 px com zoom 4.375); comum ~1x herói, chefe ~2x
  const alturaAlvo = (ehChefe ? 32 : 17) * escExtra;
  const proporcao =
    img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
  const larguraAlvo = alturaAlvo * proporcao;

  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotacao = 0;
  let alpha = op.alpha ?? 1;

  // Voadores flutuam em seno
  if (voador && op.anim !== 'morrer') {
    offsetY -= 4 + Math.sin(op.tempoSeg * 3.5) * 2.5;
  }

  if (op.anim === 'parado') {
    // Respiração 1.00 a 1.04 em 1.6s + leve balanço
    const resp = 1.02 + 0.02 * Math.sin((op.tempoSeg * Math.PI * 2) / 1.6);
    scaleY = resp;
    offsetX += Math.sin(op.tempoSeg * 2.1) * 0.4;
  } else if (op.anim === 'andar') {
    // Pulinhos (sobe 2 px) + inclinação de 4° no sentido do movimento
    offsetY -= Math.abs(Math.sin(op.tempoSeg * 10)) * 2;
    const sinal = op.direcao === 3 ? 1 : -1;
    rotacao = sinal * ((4 * Math.PI) / 180);
  } else if (op.anim === 'atacar') {
    // Avanço de 6 px e volta com easing (200 ms)
    const t = Math.min(1, (op.tempoSeg % 0.2) / 0.2);
    const ease = Math.sin(t * Math.PI);
    const sinal = op.direcao === 3 ? 1 : -1;
    offsetX += sinal * 6 * ease;
  } else if (op.anim === 'morrer') {
    // Tomba, desbota e encolhe em 400 ms
    const p = Math.min(1, Math.max(0, op.tempoSeg / 0.4));
    rotacao = (op.direcao === 3 ? 1 : -1) * p * (Math.PI / 2);
    alpha *= Math.max(0, 1 - p);
    const encolhe = 1 - p * 0.45;
    scaleX *= encolhe;
    scaleY *= encolhe;
  }

  // Dano: flash branco 80 ms + tremida de 2 px
  const emDano = Boolean(op.flashBranco || op.anim === 'dano');
  if (emDano) {
    offsetX += Math.sin(op.tempoSeg * 90) * 2;
  }

  const px = Math.round(op.x + offsetX);
  const py = Math.round(op.y + offsetY);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Sombra elíptica proporcional à largura do sprite (menor para voadores)
  const fatorSombra = voador ? 0.65 : 1;
  ctx.globalAlpha = Math.max(0, alpha * 0.42);
  ctx.fillStyle = '#080e1d';
  ctx.beginPath();
  ctx.ellipse(
    Math.round(op.x),
    Math.round(op.y + 1),
    Math.max(4, Math.round(larguraAlvo * 0.34 * fatorSombra)),
    Math.max(2, Math.round(larguraAlvo * 0.12 * fatorSombra)),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(px, py);
  if (rotacao !== 0) ctx.rotate(rotacao);

  // PNGs virados para a esquerda por padrão -> espelhar quando vai para a direita
  const espelharDireita = op.direcao === 3 ? -1 : 1;
  ctx.scale(espelharDireita * scaleX, scaleY);

  if (op.isElite) {
    const corEl =
      (op.elemento &&
        (COR_ELEMENTO as Record<string, string>)[op.elemento]) ||
      '#36dde9';
    ctx.shadowColor = corEl;
    ctx.shadowBlur = 10;
  }

  if (emDano) {
    ctx.filter = 'brightness(2.5) contrast(1.1)';
  } else if (op.paletaFiltro) {
    ctx.filter = op.paletaFiltro;
  }

  ctx.drawImage(
    img,
    Math.round(-larguraAlvo / 2),
    Math.round(-alturaAlvo),
    Math.round(larguraAlvo),
    Math.round(alturaAlvo)
  );

  ctx.restore();
  return true;
}
