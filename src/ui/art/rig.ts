// Reinos de Aurora — rig 2D de recorte para classes e monstros.
// Cada entidade é feita de partes SVG (mesmo viewBox 128x128) com um pivô e um "papel".
// A animação é procedural por papel: não precisa de quadros desenhados.
// Uso: await carregarRigs('/assets/rig/'); depois desenharEntidade(ctx, {...}) a cada quadro.

export type AnimRig = 'parado' | 'andando' | 'atacando' | 'dano' | 'morrendo';

interface ParteRig { nome: string; papel: string; pivo: [number, number]; arquivo: string; }
interface ManifestoRig { tamanho: number; entidades: Record<string, { partes: ParteRig[] }>; }

interface ParteCarregada extends ParteRig { img: HTMLImageElement; cache: Map<number, HTMLCanvasElement>; }

const RIGS = new Map<string, ParteCarregada[]>();
let TAM = 128;

export async function carregarRigs(base = '/assets/rig/'): Promise<void> {
  const resp = await fetch(base + 'rig.json');
  const man = (await resp.json()) as ManifestoRig;
  TAM = man.tamanho;
  const tarefas: Promise<void>[] = [];
  for (const [id, ent] of Object.entries(man.entidades)) {
    const partes: ParteCarregada[] = ent.partes.map((p) => ({ ...p, img: new Image(), cache: new Map() }));
    for (const p of partes) {
      tarefas.push(new Promise((ok) => { p.img.onload = () => ok(); p.img.onerror = () => ok(); p.img.src = base + p.arquivo; }));
    }
    RIGS.set(id, partes);
  }
  await Promise.all(tarefas);
}

export function temRig(id: string): boolean { return RIGS.has(id); }

// Rasteriza a parte uma vez por tamanho em pixels de tela (arredondado a 4 px) e guarda.
function rasterizada(p: ParteCarregada, pxTela: number): HTMLCanvasElement {
  const chave = Math.max(16, Math.round(pxTela / 4) * 4);
  let c = p.cache.get(chave);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = chave;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = true;
    g.drawImage(p.img, 0, 0, chave, chave);
    p.cache.set(chave, c);
  }
  return c;
}

interface Pose { r: number; dx: number; dy: number; sx: number; sy: number; }

// t em segundos desde o início da animação; fase de ataque dura `duracaoAtaque` s.
export function poseDoPapel(papel: string, anim: AnimRig, t: number, duracaoAtaque = 0.6): Pose {
  const s = Math.sin, PI = Math.PI;
  let r = 0, dx = 0, dy = 0, sx = 1, sy = 1;
  if (anim === 'parado' || anim === 'dano') {
    const b = s((t * 2 * PI) / 1.6);
    if (papel === 'cabeca') dy = b * 1.2;
    if (papel === 'braco-esq') r = b * 3;
    if (papel === 'braco-dir') r = -b * 3;
    if (papel === 'corpo-gel') { sy = 1 - 0.05 * (b + 1) / 2; sx = 1 + 0.04 * (b + 1) / 2; }
    if (papel === 'chapeu') dy = b * 1.5;
  }
  if (anim === 'andando') {
    const w = s((t * 2 * PI) / 0.5);
    if (papel === 'perna-esq') r = 24 * w;
    if (papel === 'perna-dir') r = -24 * w;
    if (papel === 'braco-esq') r = -20 * w;
    if (papel === 'braco-dir') r = 20 * w;
    if (papel === 'cabeca' || papel === 'corpo' || papel === 'chapeu') dy = -2.5 * Math.abs(w);
    if (papel === 'cabeca') r = 3 * w;
    if (papel === 'corpo-gel') { sy = 1 - 0.12 * Math.abs(w); sx = 1 + 0.1 * Math.abs(w); }
    if (papel === 'cauda') r = 18 * w;
  }
  if (anim === 'atacando') {
    const f = Math.min(1, t / duracaoAtaque);
    if (papel === 'braco-dir') {
      r = f < 0.35 ? -75 * (f / 0.35) : f < 0.5 ? -75 + 135 * ((f - 0.35) / 0.15) : 60 * (1 - (f - 0.5) / 0.5);
    }
    if (papel === 'braco-esq') r = 15 * s(f * PI);
    if ((papel === 'corpo' || papel === 'cabeca') && f > 0.3 && f < 0.7) r = 8 * s(((f - 0.3) / 0.4) * PI);
    if (papel === 'cabeca' && f > 0.35) dx = 4 * s(((f - 0.35) / 0.65) * PI);
    if (papel === 'corpo-gel') {
      sy = f < 0.5 ? 1 - 0.25 * s(f * PI) : 1 + 0.15 * s((f - 0.5) * 2 * PI);
      sx = 2 - sy;
    }
    if (papel === 'chapeu') dy = -6 * s(f * PI);
  }
  // papéis que se movem sempre
  if (papel === 'asa-esq' || papel === 'asa-dir') { const a = s((t * 2 * PI) / 0.18) * 28; r = papel === 'asa-esq' ? a : -a; }
  if (papel === 'orbita') r = (t * 40) % 360;
  if (papel === 'flutuar' || papel === 'olho' || papel === 'orbita') dy += s((t * 2 * PI) / 1.4) * 3;
  if (papel === 'olho') dx += s(t * 1.3) * 3;
  return { r, dx, dy, sx, sy };
}

export interface DesenhoEntidade {
  id: string;            // id do sprite (classe ou monstro)
  x: number; y: number;  // posição dos pés, em pixels do canvas
  altura: number;        // altura desenhada em pixels do canvas (ex.: 36 * zoom)
  anim: AnimRig;
  t: number;             // segundos desde o início da animação atual
  viradoEsquerda?: boolean;
  duracaoAtaque?: number;
  alpha?: number;
  flashBranco?: number;  // 0..1 (dano)
}

let canvasFlash: HTMLCanvasElement | null = null;

export function desenharEntidade(ctx: CanvasRenderingContext2D, d: DesenhoEntidade): boolean {
  const partes = RIGS.get(d.id);
  if (!partes) return false;
  const k = d.altura / TAM;            // escala viewBox -> canvas
  const morte = d.anim === 'morrendo' ? Math.min(1, d.t / 0.3) : 0;
  ctx.save();
  ctx.globalAlpha = (d.alpha ?? 1) * (1 - morte);
  ctx.translate(d.x, d.y);
  if (morte) ctx.scale(1 - 0.5 * morte, 1 - 0.5 * morte);
  if (d.viradoEsquerda) ctx.scale(-1, 1);
  ctx.translate(-TAM * k / 2, -TAM * k * 0.92); // pés ficam ~ y 118 do viewBox

  const alvo = d.flashBranco ? obterCanvasFlash(d.altura) : null;
  const g = alvo ? alvo.getContext('2d')! : ctx;
  if (alvo) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, alvo.width, alvo.height); }

  const animBase: AnimRig = d.anim === 'morrendo' ? 'dano' : d.anim;
  for (const p of partes) {
    const pose = poseDoPapel(p.papel, animBase, d.t, d.duracaoAtaque);
    const [px, py] = p.pivo;
    const img = rasterizada(p, d.altura);
    g.save();
    g.scale(k, k);
    g.translate(pose.dx + px, pose.dy + py);
    g.rotate((pose.r * Math.PI) / 180);
    g.scale(pose.sx, pose.sy);
    g.translate(-px, -py);
    g.drawImage(img, 0, 0, TAM, TAM);
    g.restore();
  }
  if (alvo) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = d.flashBranco!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, alvo.width, alvo.height);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    ctx.drawImage(alvo, 0, 0, TAM * k, TAM * k);
  }
  ctx.restore();
  return true;
}

function obterCanvasFlash(altura: number): HTMLCanvasElement {
  if (!canvasFlash) canvasFlash = document.createElement('canvas');
  const n = Math.ceil(altura);
  if (canvasFlash.width !== n) { canvasFlash.width = canvasFlash.height = n; }
  return canvasFlash;
}
