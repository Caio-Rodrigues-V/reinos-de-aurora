import type { DefinicaoMapa } from '../../game/data/maps';
import { CAMINHO } from '../../game/data/skills';
import { proximoRng, rngInteiro } from '../../game/rng';
import type { ClasseId } from '../../game/types';

const imagensSvg = new Map<string, HTMLImageElement>();
const statusSvg = new Map<string, 'carregando' | 'pronto' | 'erro'>();
const cacheSpritesPorTamanho = new Map<string, HTMLCanvasElement>();
const cacheFundosMapa = new Map<string, HTMLCanvasElement>();
const cacheMiniaturasMapa = new Map<string, HTMLCanvasElement>();
let flashCanvas: HTMLCanvasElement | null = null;
let callbackAoCarregar: (() => void) | undefined;

function obterImagemSvg(chave: string, url: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  const st = statusSvg.get(chave);
  if (st === 'pronto') {
    return imagensSvg.get(chave) ?? null;
  }
  if (st === 'carregando' || st === 'erro') {
    return null;
  }

  statusSvg.set(chave, 'carregando');
  const img = new Image();
  img.onload = () => {
    imagensSvg.set(chave, img);
    statusSvg.set(chave, 'pronto');
    cacheFundosMapa.clear();
    cacheMiniaturasMapa.clear();
    callbackAoCarregar?.();
  };
  img.onerror = () => {
    statusSvg.set(chave, 'erro');
  };
  img.src = url;
  return null;
}

function obterSvgRasterizado(
  chave: string,
  url: string,
  larguraFisica: number,
  alturaFisica: number
): HTMLCanvasElement | null {
  const img = obterImagemSvg(chave, url);
  if (!img) return null;

  const w = Math.max(1, Math.round(larguraFisica));
  const h = Math.max(1, Math.round(alturaFisica));
  const chaveCache = `${chave}:${w}x${h}`;
  const emCache = cacheSpritesPorTamanho.get(chaveCache);
  if (emCache) return emCache;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(img, 0, 0, w, h);
  cacheSpritesPorTamanho.set(chaveCache, off);
  return off;
}

export function iniciarAtlas(aoCarregar?: () => void): void {
  callbackAoCarregar = aoCarregar;
}

export function obterUrlSpriteVetor(id: string): string {
  return `/assets/vetor/${id}.svg`;
}

export function resolverSpriteClasse(classe: ClasseId): string {
  if (classe === 'aprendiz' || classe === 'aprendiz-celeste') {
    return 'aprendiz';
  }
  if (classe in CAMINHO) {
    return classe;
  }
  for (const [primeira, info] of Object.entries(CAMINHO)) {
    if (info.segunda.includes(classe)) {
      return primeira;
    }
    if (Object.values(info.transcendida).includes(classe)) {
      return primeira;
    }
  }
  if (classe === 'guardiao-celeste' || classe === 'furia-celeste') return 'espadachim';
  if (classe === 'arcanjo-elemental' || classe === 'oraculo') return 'arcanista';
  if (classe === 'atirador-celeste' || classe === 'trovador') return 'batedor';
  if (classe === 'espectro' || classe === 'corsario') return 'trapaceiro';
  if (classe === 'arcebispo' || classe === 'punho-celeste') return 'clerigo';
  if (classe === 'mestre-forja' || classe === 'alquimista-real') return 'mercador';
  return 'aprendiz';
}

export interface OpcoesDesenhoSprite {
  alturaMundo?: number;
  escalaPixelDpr?: number;
  flipX?: boolean;
  flashBranco?: boolean;
  alpha?: number;
  sombra?: boolean;
  escalaX?: number;
  escalaY?: number;
  rotacaoRad?: number;
}

/**
 * Desenha um sprite vetorial ancorado pelos pés em (pesX, pesY) no espaço do mundo.
 */
export function desenharSprite(
  ctx: CanvasRenderingContext2D,
  id: string,
  pesX: number,
  pesY: number,
  opcoes: OpcoesDesenhoSprite = {}
): boolean {
  const alturaMundo = opcoes.alturaMundo ?? 36;
  const larguraMundo = alturaMundo;
  const escalaDpr = Math.max(1, opcoes.escalaPixelDpr ?? 2);
  const raster = obterSvgRasterizado(
    `entidade:${id}`,
    obterUrlSpriteVetor(id),
    larguraMundo * escalaDpr,
    alturaMundo * escalaDpr
  );
  if (!raster) return false;

  const escalaX = (opcoes.flipX ? -1 : 1) * (opcoes.escalaX ?? 1);
  const escalaY = opcoes.escalaY ?? 1;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (opcoes.alpha !== undefined) {
    ctx.globalAlpha = Math.max(0, Math.min(1, opcoes.alpha));
  }

  // Sombra oval suave sob os pés
  if (opcoes.sombra !== false) {
    ctx.fillStyle = 'rgba(26, 20, 38, 0.38)';
    ctx.beginPath();
    ctx.ellipse(
      pesX,
      pesY - 1,
      larguraMundo * 0.32 * Math.abs(escalaX),
      Math.max(3, alturaMundo * 0.11),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.translate(pesX, pesY);
  if (opcoes.rotacaoRad) {
    ctx.rotate(opcoes.rotacaoRad);
  }
  ctx.scale(escalaX, escalaY);

  if (opcoes.flashBranco) {
    if (!flashCanvas) {
      flashCanvas = document.createElement('canvas');
    }
    if (
      flashCanvas.width !== raster.width ||
      flashCanvas.height !== raster.height
    ) {
      flashCanvas.width = raster.width;
      flashCanvas.height = raster.height;
    }
    const fctx = flashCanvas.getContext('2d');
    if (fctx) {
      fctx.clearRect(0, 0, flashCanvas.width, flashCanvas.height);
      fctx.globalCompositeOperation = 'source-over';
      fctx.drawImage(raster, 0, 0);
      fctx.globalCompositeOperation = 'source-atop';
      fctx.fillStyle = '#fbf6ea';
      fctx.fillRect(0, 0, flashCanvas.width, flashCanvas.height);
      ctx.drawImage(
        flashCanvas,
        -larguraMundo / 2,
        -alturaMundo,
        larguraMundo,
        alturaMundo
      );
      ctx.restore();
      return true;
    }
  }

  ctx.drawImage(
    raster,
    -larguraMundo / 2,
    -alturaMundo,
    larguraMundo,
    alturaMundo
  );
  ctx.restore();
  return true;
}

export function obterFundoMapaOffscreen(
  mapa: DefinicaoMapa,
  larguraMundo: number,
  alturaMundo: number,
  escalaDpr = 1
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const imgMapa = obterImagemSvg(
    `mapa:${mapa.id}`,
    `/assets/vetor/mapas/${mapa.id}.svg`
  );
  if (!imgMapa) return null;

  const escala = Math.max(1, escalaDpr);
  const wFis = Math.max(1, Math.round(larguraMundo * escala));
  const hFis = Math.max(1, Math.round(alturaMundo * escala));
  const chave = `${mapa.id}:${wFis}x${hFis}`;
  const emCache = cacheFundosMapa.get(chave);
  if (emCache) return emCache;

  // Verifica se todos os props do mapa já carregaram para não cachear incompleto
  let propsProntos = true;
  for (const p of mapa.props) {
    const imgProp = obterImagemSvg(
      `prop:${p.id}`,
      `/assets/vetor/props/${p.id}.svg`
    );
    if (!imgProp) propsProntos = false;
  }

  const off = document.createElement('canvas');
  off.width = wFis;
  off.height = hFis;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(escala, escala);
  ctx.drawImage(imgMapa, 0, 0, larguraMundo, alturaMundo);

  if (mapa.filtroCor) {
    ctx.fillStyle = mapa.filtroCor;
    ctx.fillRect(0, 0, larguraMundo, alturaMundo);
  }

  // Espalha 8 a 15 props vetoriais com seed determinística do mapa
  let seed = 1337;
  for (let i = 0; i < mapa.id.length; i += 1) {
    seed = (seed * 31 + mapa.id.charCodeAt(i)) >>> 0;
  }
  if (mapa.props.length > 0) {
    const qtdRes = rngInteiro(seed, 8, 15);
    seed = qtdRes.proximaSeed;
    const pesoTotal = mapa.props.reduce((acc, p) => acc + p.peso, 0);

    for (let i = 0; i < qtdRes.valor; i += 1) {
      const rProp = proximoRng(seed);
      seed = rProp.proximaSeed;
      let alvo = rProp.valor * pesoTotal;
      let escolhido = mapa.props[0].id;
      for (const p of mapa.props) {
        alvo -= p.peso;
        if (alvo <= 0) {
          escolhido = p.id;
          break;
        }
      }

      const rx = rngInteiro(seed, 24, larguraMundo - 24);
      seed = rx.proximaSeed;
      const ry = rngInteiro(seed, 24, alturaMundo - 24);
      seed = ry.proximaSeed;

      const tamProp = 36;
      const propRaster = obterSvgRasterizado(
        `prop:${escolhido}`,
        `/assets/vetor/props/${escolhido}.svg`,
        tamProp * escala,
        tamProp * escala
      );
      if (propRaster) {
        ctx.drawImage(
          propRaster,
          rx.valor - tamProp / 2,
          ry.valor - tamProp / 2,
          tamProp,
          tamProp
        );
      }
    }
  }

  if (propsProntos) {
    cacheFundosMapa.set(chave, off);
  }
  return off;
}

export function desenharMiniaturaMapa(
  canvas: HTMLCanvasElement,
  mapa: DefinicaoMapa
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const chave = `${mapa.id}:${canvas.width}x${canvas.height}`;
  const emCache = cacheMiniaturasMapa.get(chave);
  if (emCache) {
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(emCache, 0, 0);
    return;
  }

  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const octx = off.getContext('2d');
  if (!octx) return;

  octx.imageSmoothingEnabled = true;
  octx.clearRect(0, 0, off.width, off.height);

  const fundo = obterFundoMapaOffscreen(mapa, off.width, off.height, 1);
  if (fundo) {
    octx.drawImage(fundo, 0, 0, off.width, off.height);
  } else {
    octx.fillStyle = '#11162a';
    octx.fillRect(0, 0, off.width, off.height);
  }

  const total = mapa.monstros.length;
  let monstrosProntos = true;
  mapa.monstros.forEach((m, idx) => {
    const x = Math.round(((idx + 1) / (total + 1)) * off.width);
    const y = Math.round(off.height * 0.78);
    if (m.sprite) {
      const ok = desenharSprite(octx, m.sprite, x, y, {
        alturaMundo: 32,
        escalaPixelDpr: 2,
        sombra: true,
      });
      if (!ok) monstrosProntos = false;
    }
  });

  if (fundo && monstrosProntos) {
    cacheMiniaturasMapa.set(chave, off);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(off, 0, 0);
}
