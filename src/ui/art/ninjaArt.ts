import {
  ARTE_CLASSES,
  ARTE_FX,
  ARTE_MAPAS,
  ARTE_MONSTROS,
  obterArteClasse,
  obterArteMonstro,
  type PropMapaConfig,
  type TipoFxNinja,
} from '../../game/data/arte';
import type { DefinicaoMapa } from '../../game/data/maps';
import { iconeItem } from '../../game/data/itemIcones';
import type { VisualEquipamentoResumo } from '../../game/data/items';
import { proximoRng, rngInteiro } from '../../game/rng';
import type { ClasseId } from '../../game/types';
import { carregarCenarioMapa } from './cenarios';

export type Direcao4 = 0 | 1 | 2 | 3; // 0=Baixo, 1=Cima, 2=Esquerda, 3=Direita
export type AnimNinja = 'parado' | 'andar' | 'atacar' | 'dano' | 'morrer';

const imagens = new Map<string, HTMLImageElement>();
const cacheFundos = new Map<string, HTMLCanvasElement>();
const cacheMiniaturas = new Map<string, HTMLCanvasElement>();
let flashCanvas: HTMLCanvasElement | null = null;
let callbackAoCarregar: (() => void) | undefined;
let iniciado = false;

function carregarImagem(url: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = imagens.get(url);
  if (!img) {
    img = new Image();
    img.onload = () => {
      cacheFundos.clear();
      cacheMiniaturas.clear();
      callbackAoCarregar?.();
    };
    img.src = url;
    imagens.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function obterImagemUrl(url: string): HTMLImageElement | null {
  return carregarImagem(url);
}

export function iniciarArteNinja(aoCarregar?: () => void): void {
  callbackAoCarregar = aoCarregar;
  if (iniciado || typeof window === 'undefined') return;
  iniciado = true;

  for (const c of Object.values(ARTE_CLASSES)) {
    carregarImagem(c.sheet);
    carregarImagem(c.faceset);
  }
  for (const m of Object.values(ARTE_MONSTROS)) {
    carregarImagem(m.sheet);
    carregarImagem(m.faceset);
  }
  for (const mp of Object.values(ARTE_MAPAS)) {
    carregarImagem(mp.tilesetChao);
    if (mp.tilesetDetalhe) carregarImagem(mp.tilesetDetalhe);
    for (const p of mp.props) {
      if (p.tileset) carregarImagem(p.tileset);
    }
  }
  carregarImagem(ARTE_FX.tilesetNature);
  carregarImagem(ARTE_FX.slash);
  carregarImagem(ARTE_FX.magic);
  carregarImagem(ARTE_FX.smoke);
  carregarImagem(ARTE_FX.explosion);
  carregarImagem(ARTE_FX.flam);
  carregarImagem(ARTE_FX.ice);
  carregarImagem(ARTE_FX.thunder);
  carregarImagem(ARTE_FX.water);
  carregarImagem(ARTE_FX.rockSpike);
  carregarImagem(ARTE_FX.plant);
}

export function calcularDirecao4(dx: number, dy: number): Direcao4 {
  if (Math.hypot(dx, dy) < 0.05) return 0;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx < 0 ? 2 : 3;
  }
  return dy < 0 ? 1 : 0;
}

export interface OpcoesDesenhoNinja {
  tipo: 'classe' | 'monstro';
  id: string;
  visualAprendizId?: string;
  paletaFiltro?: string;
  x: number;
  y: number;
  direcao: Direcao4;
  anim: AnimNinja;
  tempoSeg: number;
  flashBranco?: boolean;
  alpha?: number;
  escala?: number;
  visualEquipado?: VisualEquipamentoResumo;
}

/**
 * Desenha um ator do Ninja Adventure em 16x16 do mundo (com zoom 3x = 48px na tela).
 */
export function desenharAtorNinja(
  ctx: CanvasRenderingContext2D,
  op: OpcoesDesenhoNinja
): boolean {
  const arte =
    op.tipo === 'classe'
      ? obterArteClasse(op.id as ClasseId, op.visualAprendizId)
      : obterArteMonstro(op.id);
  const img = carregarImagem(arte.sheet);
  if (!img) return false;

  const col = op.direcao;
  let row = 0;

  if (op.anim === 'parado') {
    row = 0;
  } else if (op.anim === 'andar') {
    row = Math.floor(op.tempoSeg / 0.14) % arte.linhasWalk;
  } else if (op.anim === 'atacar') {
    row = arte.temAtaque ? 4 : Math.floor(op.tempoSeg / 0.1) % arte.linhasWalk;
  } else if (op.anim === 'morrer') {
    row = arte.temAtaque ? 6 : 0;
  } else {
    row = 0;
  }

  const esc = op.escala ?? 1;
  const ehBossStrip = op.id.startsWith('chefe-');
  const fw = ehBossStrip ? Math.min(50, img.naturalWidth) : 16;
  const fh = ehBossStrip ? img.naturalHeight : 16;
  const numQuadrosBoss = ehBossStrip
    ? Math.max(1, Math.floor(img.naturalWidth / Math.max(1, fw)))
    : 1;
  const sx = ehBossStrip
    ? (Math.floor(op.tempoSeg / 0.16) % numQuadrosBoss) * fw
    : (op.anim === 'morrer' && arte.temAtaque ? 0 : col) * 16;
  const sy = ehBossStrip ? 0 : row * 16;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (op.alpha !== undefined) {
    ctx.globalAlpha = Math.max(0, Math.min(1, op.alpha));
  }
  if (op.paletaFiltro) {
    ctx.filter = op.paletaFiltro;
  }

  const dw = Math.round((ehBossStrip ? 18 : 16) * esc);
  const dh = Math.round((ehBossStrip ? 18 : 16) * esc);

  // Sombra suave no chão
  ctx.fillStyle = 'rgba(13, 11, 18, 0.42)';
  ctx.beginPath();
  ctx.ellipse(op.x, op.y + 5 * esc, 6 * esc, 2.5 * esc, 0, 0, Math.PI * 2);
  ctx.fill();

  const dx = Math.round(op.x - dw / 2);
  const dy = Math.round(op.y - dh * 0.65);

  const corCapaPorRaridade: Record<string, string> = {
    comum: '#6b6f8a',
    incomum: '#5fae4f',
    raro: '#5fd3f5',
    epico: '#b97cff',
    lendario: '#ffd75e',
  };
  const ve = op.visualEquipado;
  const desenharCapa = () => {
    if (!ve?.capaRaridade) return;
    ctx.save();
    ctx.fillStyle = corCapaPorRaridade[ve.capaRaridade] ?? '#6b6f8a';
    const cw = Math.round(10 * esc);
    const ch = Math.round(8 * esc);
    const cx = Math.round(op.x - cw / 2 + (op.direcao === 2 ? 1.5 * esc : op.direcao === 3 ? -1.5 * esc : 0));
    const cy = Math.round(dy + 6 * esc);
    ctx.fillRect(cx, cy, cw, ch);
    ctx.restore();
  };

  if (ve?.capaRaridade && op.direcao !== 1) {
    desenharCapa();
  }

  if (op.flashBranco) {
    if (!flashCanvas) {
      flashCanvas = document.createElement('canvas');
    }
    if (flashCanvas.width !== fw || flashCanvas.height !== fh) {
      flashCanvas.width = fw;
      flashCanvas.height = fh;
    }
    const fctx = flashCanvas.getContext('2d');
    if (fctx) {
      fctx.clearRect(0, 0, fw, fh);
      fctx.globalCompositeOperation = 'source-over';
      fctx.drawImage(img, sx, sy, fw, fh, 0, 0, fw, fh);
      fctx.globalCompositeOperation = 'source-atop';
      fctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      fctx.fillRect(0, 0, fw, fh);
      ctx.drawImage(flashCanvas, dx, dy, dw, dh);
      ctx.restore();
      return true;
    }
  }

  ctx.drawImage(img, sx, sy, fw, fh, dx, dy, dw, dh);

  if (ve?.capaRaridade && op.direcao === 1) {
    desenharCapa();
  }

  if (ve?.cabecaItemId && !ve.esconderChapeu) {
    const imgHat = carregarImagem(iconeItem(ve.cabecaItemId));
    if (imgHat) {
      const hw = Math.round(11 * esc);
      const hh = Math.round(9 * esc);
      const hxOff = op.direcao === 2 ? -1 * esc : op.direcao === 3 ? 1 * esc : 0;
      ctx.drawImage(
        imgHat,
        Math.round(op.x - hw / 2 + hxOff),
        Math.round(dy - 2.5 * esc),
        hw,
        hh
      );
    }
  }

  if (ve?.arma) {
    const base =
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ??
      '/';
    const imgArma = carregarImagem(
      `${base}assets/ninja/Items/WeaponCharacter/${ve.arma}/SpriteInHand.png`
    );
    if (imgArma) {
      const offsets: Record<Direcao4, { x: number; y: number; rot: number }> = {
        0: { x: 4.5, y: 2.5, rot: 0.25 },
        1: { x: -4.5, y: -1.5, rot: -0.25 },
        2: { x: -5.5, y: 1.5, rot: -0.45 },
        3: { x: 5.5, y: 1.5, rot: 0.45 },
      };
      const off = offsets[op.direcao];
      const swing =
        op.anim === 'atacar' ? Math.sin(op.tempoSeg * 24) * 0.95 : 0;
      const aw = Math.round(10 * esc);
      const ah = Math.round(10 * esc);
      ctx.save();
      ctx.translate(op.x + off.x * esc, op.y + off.y * esc);
      ctx.rotate(off.rot + swing);
      ctx.drawImage(imgArma, -aw / 2, -ah / 2, aw, ah);
      ctx.restore();
    }
  }

  ctx.restore();
  return true;
}

const QUADROS_FX: Record<TipoFxNinja, number> = {
  slash: 4,
  magic: 6,
  smoke: 6,
  explosion: 9,
  flam: 8,
  ice: 10,
  thunder: 8,
  water: 11,
  rockSpike: 9,
  plant: 8,
};

export function desenharFxNinja(
  ctx: CanvasRenderingContext2D,
  tipo: TipoFxNinja,
  x: number,
  y: number,
  progresso0a1: number,
  escala = 1
): void {
  const url = ARTE_FX[tipo];
  const img = carregarImagem(url);
  if (!img) return;
  const quadros = QUADROS_FX[tipo] ?? 6;
  const fw = Math.floor(img.naturalWidth / quadros);
  const fh = img.naturalHeight;
  const q = Math.min(quadros - 1, Math.max(0, Math.floor(progresso0a1 * quadros)));
  const dw = Math.round(fw * escala);
  const dh = Math.round(fh * escala);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img,
    q * fw,
    0,
    fw,
    fh,
    Math.round(x - dw / 2),
    Math.round(y - dh / 2),
    dw,
    dh
  );
  ctx.restore();
}

export interface PropMapaInstancia {
  cfg: PropMapaConfig;
  x: number;
  y: number;
  img: HTMLImageElement;
}

const cachePropsMapa = new Map<string, Array<{ cfg: PropMapaConfig; x: number; y: number }>>();

function sortearPropPorPeso(
  props: PropMapaConfig[],
  seed: number
): { prop: PropMapaConfig; proximaSeed: number } {
  const pesoTotal = props.reduce((acc, p) => acc + Math.max(1, p.peso ?? 1), 0);
  const r = proximoRng(seed);
  let alvo = r.valor * pesoTotal;
  for (const p of props) {
    alvo -= Math.max(1, p.peso ?? 1);
    if (alvo <= 0) {
      return { prop: p, proximaSeed: r.proximaSeed };
    }
  }
  return { prop: props[0], proximaSeed: r.proximaSeed };
}

function gerarLayoutPropsMapa(
  mapa: DefinicaoMapa,
  largura: number,
  altura: number
): Array<{ cfg: PropMapaConfig; x: number; y: number }> {
  const chave = `${mapa.id}:${largura}x${altura}`;
  const emCache = cachePropsMapa.get(chave);
  if (emCache) return emCache;

  const cfg = ARTE_MAPAS[mapa.id];
  if (!cfg || cfg.props.length === 0) return [];

  let seed = 1337;
  for (let i = 0; i < mapa.id.length; i += 1) {
    seed = (seed * 31 + mapa.id.charCodeAt(i)) >>> 0;
  }

  const margem = Math.min(40, Math.floor(Math.min(largura, altura) * 0.2));
  const minDist = largura >= 300 ? 24 : 12;
  const qtdAlvo = largura >= 300 ? 34 : 10;
  const gerados: Array<{ cfg: PropMapaConfig; x: number; y: number }> = [];

  for (let tent = 0; tent < qtdAlvo * 6 && gerados.length < qtdAlvo; tent += 1) {
    const sort = sortearPropPorPeso(cfg.props, seed);
    seed = sort.proximaSeed;
    const rx = rngInteiro(seed, margem, Math.max(margem, largura - margem));
    seed = rx.proximaSeed;
    const ry = rngInteiro(seed, margem, Math.max(margem, altura - margem));
    seed = ry.proximaSeed;

    const pertoDeOutro = gerados.some(
      (g) => Math.hypot(g.x - rx.valor, g.y - ry.valor) < minDist
    );
    if (!pertoDeOutro) {
      gerados.push({ cfg: sort.prop, x: rx.valor, y: ry.valor });
    }
  }

  cachePropsMapa.set(chave, gerados);
  return gerados;
}

export function obterPropsAltosMapaNinja(
  mapa: DefinicaoMapa,
  largura: number,
  altura: number
): PropMapaInstancia[] {
  const imgNature = carregarImagem(ARTE_FX.tilesetNature);
  if (!imgNature) return [];
  const layout = gerarLayoutPropsMapa(mapa, largura, altura);
  const altos: PropMapaInstancia[] = [];
  for (const item of layout) {
    if (item.cfg.h < 32) continue;
    const img = item.cfg.tileset
      ? carregarImagem(item.cfg.tileset) ?? imgNature
      : imgNature;
    altos.push({ cfg: item.cfg, x: item.x, y: item.y, img });
  }
  return altos;
}

export function obterFundoMapaNinja(
  mapa: DefinicaoMapa,
  largura: number,
  altura: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cfg = ARTE_MAPAS[mapa.id];
  if (!cfg) {
    console.warn(`[Arte] Mapa sem arte configurada: ${mapa.id}`);
    return null;
  }
  const imgChao = carregarImagem(cfg.tilesetChao);
  const imgDetalhe = cfg.tilesetDetalhe
    ? carregarImagem(cfg.tilesetDetalhe)
    : imgChao;
  const imgNature = carregarImagem(ARTE_FX.tilesetNature);
  if (!imgChao || !imgDetalhe || !imgNature) return null;

  for (const p of cfg.props) {
    if (p.tileset && !carregarImagem(p.tileset)) return null;
  }

  const chave = `${mapa.id}:${largura}x${altura}`;
  const emCache = cacheFundos.get(chave);
  if (emCache) return emCache;

  const off = document.createElement('canvas');
  off.width = largura;
  off.height = altura;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = false;

  // Preenche o chão com o tileset 16x16
  for (let y = 0; y < altura; y += 16) {
    for (let x = 0; x < largura; x += 16) {
      const hash = ((x / 16) * 73856093) ^ ((y / 16) * 19349663);
      const usarDetalhe =
        cfg.tileDetalheX !== undefined &&
        cfg.tileDetalheY !== undefined &&
        Math.abs(hash) % 25 === 0;
      ctx.drawImage(
        usarDetalhe ? imgDetalhe : imgChao,
        usarDetalhe ? cfg.tileDetalheX! : cfg.tileChaoX,
        usarDetalhe ? cfg.tileDetalheY! : cfg.tileChaoY,
        16,
        16,
        x,
        y,
        16,
        16
      );
    }
  }

  // Props baixos (h < 32) ancorados pela base no fundo
  const layout = gerarLayoutPropsMapa(mapa, largura, altura);
  for (const item of layout) {
    const p = item.cfg;
    if (p.h >= 32) continue;
    const imgProp = p.tileset ? carregarImagem(p.tileset) ?? imgNature : imgNature;
    ctx.drawImage(
      imgProp,
      p.x,
      p.y,
      p.w,
      p.h,
      Math.round(item.x - p.w / 2),
      Math.round(item.y - p.h),
      p.w,
      p.h
    );
  }

  // Filtro leve escuro para manter o clima
  ctx.fillStyle = cfg.filtroEscuro;
  ctx.fillRect(0, 0, largura, altura);

  cacheFundos.set(chave, off);
  return off;
}

export function obterFundoTorreNinja(
  largura: number,
  altura: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const urlFloor = '/assets/ninja/Backgrounds/Tilesets/TilesetFloor.png';
  const urlDungeon = '/assets/ninja/Backgrounds/Tilesets/TilesetDungeon.png';
  const imgFloor = carregarImagem(urlFloor);
  const imgDungeon = carregarImagem(urlDungeon);
  if (!imgFloor || !imgDungeon) return null;

  const chave = `__torre__:${largura}x${altura}`;
  const emCache = cacheFundos.get(chave);
  if (emCache) return emCache;

  const off = document.createElement('canvas');
  off.width = largura;
  off.height = altura;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < altura; y += 16) {
    for (let x = 0; x < largura; x += 16) {
      const borda = x < 32 || x >= largura - 32 || y < 32 || y >= altura - 32;
      if (borda) {
        ctx.drawImage(imgDungeon, 48, 32, 16, 16, x, y, 16, 16);
      } else {
        const hash = ((x / 16) * 73856093) ^ ((y / 16) * 19349663);
        const det = Math.abs(hash) % 16 === 0;
        ctx.drawImage(
          imgFloor,
          det ? 208 : 192,
          240,
          16,
          16,
          x,
          y,
          16,
          16
        );
      }
    }
  }

  // Pilares de pedra em volta da arena
  const pilares = [
    [largura / 2 - 120, altura / 2 - 90],
    [largura / 2 + 120, altura / 2 - 90],
    [largura / 2 - 120, altura / 2 + 80],
    [largura / 2 + 120, altura / 2 + 80],
  ];
  for (const [px, py] of pilares) {
    ctx.drawImage(imgDungeon, 32, 32, 16, 16, px - 8, py - 8, 16, 16);
  }

  ctx.fillStyle = 'rgba(13, 11, 18, 0.56)';
  ctx.fillRect(0, 0, largura, altura);

  cacheFundos.set(chave, off);
  return off;
}

export function obterFundoCidadeNinja(
  largura: number,
  altura: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const urlFloor = '/assets/ninja/Backgrounds/Tilesets/TilesetFloor.png';
  const urlHouse = '/assets/ninja/Backgrounds/Tilesets/TilesetHouse.png';
  const imgFloor = carregarImagem(urlFloor);
  const imgHouse = carregarImagem(urlHouse);
  if (!imgFloor || !imgHouse) return null;

  const chave = `__cidade__:${largura}x${altura}`;
  const emCache = cacheFundos.get(chave);
  if (emCache) return emCache;

  const off = document.createElement('canvas');
  off.width = largura;
  off.height = altura;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  // Piso de pedra uniforme da praça da Cidade de Aurora (sem listras)
  for (let y = 0; y < altura; y += 16) {
    for (let x = 0; x < largura; x += 16) {
      const naCruzX = x >= 496 && x < 528 && y >= 208 && y < 400;
      const naCruzY = y >= 288 && y < 320 && x >= 352 && x < 672;
      if (naCruzX || naCruzY) {
        ctx.drawImage(imgFloor, 32, 16, 16, 16, x, y, 16, 16);
      } else {
        ctx.drawImage(imgFloor, 192, 224, 16, 16, x, y, 16, 16);
      }
    }
  }

  // Fonte de pedra no centro da praça (512, 300)
  const fx = 512;
  const fy = 300;
  ctx.fillStyle = '#475066';
  ctx.beginPath();
  ctx.arc(fx, fy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f7c99';
  ctx.beginPath();
  ctx.arc(fx, fy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38a3d1';
  ctx.beginPath();
  ctx.arc(fx, fy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8be4ff';
  ctx.beginPath();
  ctx.arc(fx - 2, fy - 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Casas inteiras dentro da praça (nenhuma cortada em 1366x768 ou 390x844)
  const estruturas = [
    { sx: 0, sy: 0, sw: 64, sh: 48, dx: 368, dy: 204 },   // Loja
    { sx: 464, sy: 64, sw: 48, sh: 64, dx: 488, dy: 188 }, // Torre Infinita
    { sx: 368, sy: 0, sw: 48, sh: 48, dx: 596, dy: 204 },  // Ferreiro
    { sx: 304, sy: 0, sw: 64, sh: 48, dx: 368, dy: 326 },  // Mestre de Caça
    { sx: 192, sy: 0, sw: 64, sh: 48, dx: 480, dy: 326 },  // Mestre de Classes
    { sx: 256, sy: 0, sw: 48, sh: 48, dx: 596, dy: 326 },  // Guarda-Volumes
  ];
  for (const st of estruturas) {
    ctx.drawImage(imgHouse, st.sx, st.sy, st.sw, st.sh, st.dx, st.dy, st.sw, st.sh);
  }

  ctx.fillStyle = 'rgba(13, 11, 18, 0.16)';
  ctx.fillRect(0, 0, largura, altura);

  cacheFundos.set(chave, off);
  return off;
}

export function desenharMiniaturaMapaNinja(
  canvas: HTMLCanvasElement,
  mapa: DefinicaoMapa
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const chave = `${mapa.id}:${canvas.width}x${canvas.height}`;
  const emCache = cacheMiniaturas.get(chave);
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

  const cenarioWebp = carregarCenarioMapa(mapa.id);
  if (cenarioWebp) {
    octx.imageSmoothingEnabled = true;
    octx.drawImage(cenarioWebp, 0, 0, off.width, off.height);
    octx.imageSmoothingEnabled = false;
  } else {
    const fundo = obterFundoMapaNinja(mapa, off.width, off.height);
    if (fundo) {
      octx.drawImage(fundo, 0, 0);
    } else {
      octx.fillStyle = '#0d0b12';
      octx.fillRect(0, 0, off.width, off.height);
    }

    for (const alt of obterPropsAltosMapaNinja(mapa, off.width, off.height)) {
      octx.drawImage(
        alt.img,
        alt.cfg.x,
        alt.cfg.y,
        alt.cfg.w,
        alt.cfg.h,
        Math.round(alt.x - alt.cfg.w / 2),
        Math.round(alt.y - alt.cfg.h),
        alt.cfg.w,
        alt.cfg.h
      );
    }
  }

  let todosProntos = Boolean(cenarioWebp || obterFundoMapaNinja(mapa, off.width, off.height));
  const total = mapa.monstros.length;
  mapa.monstros.forEach((m, idx) => {
    const arte = obterArteMonstro(m.id);
    const img = carregarImagem(arte.sheet);
    if (!img) {
      todosProntos = false;
      return;
    }
    const x = Math.round(((idx + 1) / (total + 1)) * off.width);
    const y = Math.round(off.height * 0.55);
    octx.drawImage(img, 0, 0, 16, 16, x - 16, y - 16, 32, 32);
  });

  if (todosProntos) {
    cacheMiniaturas.set(chave, off);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(off, 0, 0);
}
