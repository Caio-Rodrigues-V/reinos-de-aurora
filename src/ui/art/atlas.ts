import type { DefinicaoMapa } from '../../game/data/maps';
import { CAMINHO } from '../../game/data/skills';
import { proximoRng, rngInteiro } from '../../game/rng';
import type { ClasseId } from '../../game/types';

interface SpriteAtlasEntry {
  x: number;
  y: number;
  w: number;
  h: number;
  quadros: number;
  tipo: 'classe' | 'monstro';
}

interface SpritesAtlasJson {
  tamanho: number;
  quadros: number;
  sprites: Record<string, SpriteAtlasEntry>;
}

interface TileEntry {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TilesAtlasJson {
  tamanho: number;
  tiles: Record<string, TileEntry>;
  props: Record<string, TileEntry>;
}

let spritesImg: HTMLImageElement | null = null;
let spritesData: SpritesAtlasJson | null = null;
let tilesImg: HTMLImageElement | null = null;
let tilesData: TilesAtlasJson | null = null;
let iniciado = false;

const cacheFundosMapa = new Map<string, HTMLCanvasElement>();
const cacheMiniaturasMapa = new Map<string, HTMLCanvasElement>();
let flashCanvas: HTMLCanvasElement | null = null;

export function iniciarAtlas(aoCarregar?: () => void): void {
  if (iniciado || typeof window === 'undefined') return;
  iniciado = true;

  const imgS = new Image();
  imgS.onload = () => {
    spritesImg = imgS;
    cacheMiniaturasMapa.clear();
    aoCarregar?.();
  };
  imgS.src = '/assets/sprites.png';

  const imgT = new Image();
  imgT.onload = () => {
    tilesImg = imgT;
    cacheFundosMapa.clear();
    cacheMiniaturasMapa.clear();
    aoCarregar?.();
  };
  imgT.src = '/assets/tiles.png';

  void fetch('/assets/sprites.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((json: SpritesAtlasJson | null) => {
      if (json) {
        spritesData = json;
        cacheMiniaturasMapa.clear();
        aoCarregar?.();
      }
    })
    .catch(() => {});

  void fetch('/assets/tiles.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((json: TilesAtlasJson | null) => {
      if (json) {
        tilesData = json;
        cacheFundosMapa.clear();
        cacheMiniaturasMapa.clear();
        aoCarregar?.();
      }
    })
    .catch(() => {});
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
  // Fallback para classes antigas caso existam em saves legados
  if (classe === 'guardiao-celeste' || classe === 'furia-celeste') return 'espadachim';
  if (classe === 'arcanjo-elemental' || classe === 'oraculo') return 'arcanista';
  if (classe === 'atirador-celeste' || classe === 'trovador') return 'batedor';
  if (classe === 'espectro' || classe === 'corsario') return 'trapaceiro';
  if (classe === 'arcebispo' || classe === 'punho-celeste') return 'clerigo';
  if (classe === 'mestre-forja' || classe === 'alquimista-real') return 'mercador';
  return 'aprendiz';
}

export function escalaInteiraSprite(): number {
  if (typeof window === 'undefined') return 4;
  return window.innerWidth < 768 ? 3 : 4;
}

export interface OpcoesDesenhoSprite {
  escala?: number;
  flipX?: boolean;
  flashBranco?: boolean;
  alpha?: number;
  sombra?: boolean;
  agoraMs?: number;
}

export function desenharSprite(
  ctx: CanvasRenderingContext2D,
  id: string,
  centroX: number,
  centroY: number,
  opcoes: OpcoesDesenhoSprite = {}
): boolean {
  if (!spritesImg || !spritesData) return false;
  const entry = spritesData.sprites[id];
  if (!entry) return false;

  const escala = Math.max(1, Math.round(opcoes.escala ?? escalaInteiraSprite()));
  const agoraMs = opcoes.agoraMs ?? Date.now();
  const quadro =
    entry.quadros > 1 ? Math.floor(agoraMs / 400) % entry.quadros : 0;
  const sx = entry.x + quadro * entry.w;
  const sy = entry.y;
  const dw = entry.w * escala;
  const dh = entry.h * escala;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (opcoes.alpha !== undefined) {
    ctx.globalAlpha = Math.max(0, Math.min(1, opcoes.alpha));
  }

  // Sombra oval embaixo do sprite
  if (opcoes.sombra !== false) {
    ctx.fillStyle = 'rgba(26, 20, 38, 0.45)';
    ctx.beginPath();
    ctx.ellipse(
      Math.round(centroX),
      Math.round(centroY + dh / 2 - 2),
      Math.round(dw * 0.34),
      Math.max(4, Math.round(escala * 1.6)),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.translate(Math.round(centroX), Math.round(centroY));
  if (opcoes.flipX) {
    ctx.scale(-1, 1);
  }

  if (opcoes.flashBranco) {
    if (!flashCanvas) {
      flashCanvas = document.createElement('canvas');
      flashCanvas.width = 16;
      flashCanvas.height = 16;
    }
    const fctx = flashCanvas.getContext('2d');
    if (fctx) {
      fctx.clearRect(0, 0, 16, 16);
      fctx.globalCompositeOperation = 'source-over';
      fctx.drawImage(spritesImg, sx, sy, entry.w, entry.h, 0, 0, 16, 16);
      fctx.globalCompositeOperation = 'source-atop';
      fctx.fillStyle = '#fbf6ea';
      fctx.fillRect(0, 0, 16, 16);
      ctx.drawImage(flashCanvas, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      return true;
    }
  }

  ctx.drawImage(
    spritesImg,
    sx,
    sy,
    entry.w,
    entry.h,
    -dw / 2,
    -dh / 2,
    dw,
    dh
  );
  ctx.restore();
  return true;
}

function hashTexto(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function obterFundoMapaOffscreen(
  mapa: DefinicaoMapa,
  largura: number,
  altura: number
): HTMLCanvasElement | null {
  if (!tilesImg || !tilesData) return null;

  const chave = `${mapa.id}:${largura}x${altura}`;
  const existente = cacheFundosMapa.get(chave);
  if (existente) return existente;

  const tileDef =
    tilesData.tiles[mapa.tile] ?? tilesData.tiles['campos-de-aurora'];
  if (!tileDef) return null;

  const off = document.createElement('canvas');
  off.width = largura;
  off.height = altura;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  let seed = hashTexto(mapa.id);
  const escalaTile = 2; // 16x16 -> 32x32
  const passo = tileDef.w * escalaTile;

  for (let y = 0; y < altura; y += passo) {
    for (let x = 0; x < largura; x += passo) {
      const r1 = proximoRng(seed);
      seed = r1.proximaSeed;
      const r2 = proximoRng(seed);
      seed = r2.proximaSeed;

      ctx.save();
      ctx.translate(x + passo / 2, y + passo / 2);
      ctx.scale(r1.valor > 0.5 ? -1 : 1, r2.valor > 0.5 ? -1 : 1);
      ctx.drawImage(
        tilesImg,
        tileDef.x,
        tileDef.y,
        tileDef.w,
        tileDef.h,
        -passo / 2,
        -passo / 2,
        passo,
        passo
      );
      ctx.restore();
    }
  }

  if (mapa.filtroCor) {
    ctx.fillStyle = mapa.filtroCor;
    ctx.fillRect(0, 0, largura, altura);
  }

  // Espalha 8 a 15 props com a mesma seed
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

      const propDef = tilesData.props[escolhido];
      if (!propDef) continue;

      const rx = rngInteiro(seed, 24, largura - 24);
      seed = rx.proximaSeed;
      const ry = rngInteiro(seed, 24, altura - 24);
      seed = ry.proximaSeed;

      const pw = propDef.w * 2;
      const ph = propDef.h * 2;
      ctx.drawImage(
        tilesImg,
        propDef.x,
        propDef.y,
        propDef.w,
        propDef.h,
        rx.valor - pw / 2,
        ry.valor - ph / 2,
        pw,
        ph
      );
    }
  }

  cacheFundosMapa.set(chave, off);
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
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(emCache, 0, 0);
    return;
  }

  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const octx = off.getContext('2d');
  if (!octx) return;

  octx.imageSmoothingEnabled = false;
  octx.clearRect(0, 0, off.width, off.height);

  const fundo = obterFundoMapaOffscreen(mapa, off.width, off.height);
  if (fundo) {
    octx.drawImage(fundo, 0, 0);
  } else {
    octx.fillStyle = '#11162a';
    octx.fillRect(0, 0, off.width, off.height);
  }

  const total = mapa.monstros.length;
  mapa.monstros.forEach((m, idx) => {
    const x = Math.round(((idx + 1) / (total + 1)) * off.width);
    const y = Math.round(off.height * 0.56);
    if (m.sprite) {
      desenharSprite(octx, m.sprite, x, y, { escala: 2, sombra: true });
    }
  });

  if (spritesImg && spritesData && tilesImg && tilesData) {
    cacheMiniaturasMapa.set(chave, off);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(off, 0, 0);
}
