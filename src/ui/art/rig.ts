// Reinos de Aurora — Sistema de animação esquelética 2D (Etapa 9A)
// Suporta rigs esqueléticos hierárquicos (viewBox 256x256, ossos, clipes com easing,
// mistura de 120 ms, mola secundária para capa/cabelo, rastro de arma, poeira e ossos debug)
// com fallback automático para rigs de recorte legados até serem migrados.

export type AnimRig =
  | 'parado'
  | 'andando'
  | 'andar'
  | 'atacando'
  | 'atacar'
  | 'conjurar'
  | 'dano'
  | 'morrendo'
  | 'morrer';

export type TipoEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export interface OssoDefinicao {
  nome: string;
  pai: string | null;
  pivo: [number, number];
  ordem: number;
  arquivo: string;
  papel?: string;
  aditivo?: boolean;
  mola?: 'capa' | 'cabelo';
}

export interface QuadroChaveOsso {
  t: number; // 0..1
  r?: number; // rotação em graus
  dx?: number;
  dy?: number;
  sx?: number;
  sy?: number;
  easing?: TipoEasing;
}

export interface ClipeDefinicao {
  duracao: number; // segundos
  loop?: boolean;
  rastroArma?: [number, number]; // janela [inicio, fim] normalizada 0..1 para rastro curvo
  passos?: number[]; // instantes normalizados 0..1 para poeira no chão
  ossos: Record<string, QuadroChaveOsso[]>;
}

export interface RigEsqueleticoJson {
  versao: 2;
  tamanho: number;
  velocidadeRefPx?: number;
  ossos: OssoDefinicao[];
  clipes: Record<string, ClipeDefinicao>;
}

interface OssoCarregado extends OssoDefinicao {
  img: HTMLImageElement;
  cache: Map<string, HTMLCanvasElement>;
}

interface RigEsqueleticoCarregado {
  id: string;
  tamanho: number;
  velocidadeRefPx: number;
  ossos: OssoCarregado[];
  ossosPorNome: Map<string, OssoCarregado>;
  ordemDesenho: OssoCarregado[];
  clipes: Record<string, ClipeDefinicao>;
}

// Fallback legado (Etapa 8) para entidades ainda não convertidas em 9B/9C
interface ParteRigLegado {
  nome: string;
  papel: string;
  pivo: [number, number];
  arquivo: string;
}
interface ManifestoRigLegado {
  tamanho: number;
  entidades: Record<string, { partes: ParteRigLegado[] }>;
}
interface ParteCarregadaLegado extends ParteRigLegado {
  img: HTMLImageElement;
  cache: Map<number, HTMLCanvasElement>;
}

const RIGS_ESQ = new Map<string, RigEsqueleticoCarregado>();
const RIGS_LEGADO = new Map<string, ParteCarregadaLegado[]>();
let TAM_LEGADO = 128;

export const ENTIDADES_RIG_PADRAO = [
  'aprendiz',
  'espadachim',
  'arcanista',
  'batedor',
  'trapaceiro',
  'clerigo',
  'mercador',
  'gelinho',
  'cogumini',
  'besouro-lixa',
  'lobo-cinza',
  'vespa-fagulha',
  'esporo-sombrio',
  'morcego-rubi',
  'golem-de-barro',
  'sentinela-quebrada',
];

function aplicarEasing(t: number, easing?: TipoEasing): number {
  const u = Math.max(0, Math.min(1, t));
  if (easing === 'easeIn') return u * u;
  if (easing === 'easeOut') return 1 - (1 - u) * (1 - u);
  if (easing === 'easeInOut') {
    return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }
  return u;
}

export function normalizarNomeClipe(anim: AnimRig): string {
  if (anim === 'andando') return 'andar';
  if (anim === 'atacando') return 'atacar';
  if (anim === 'morrendo') return 'morrer';
  return anim;
}

export async function carregarRigEsqueletico(
  base: string,
  id: string
): Promise<boolean> {
  try {
    const resp = await fetch(`${base}${id}/rig.json`);
    if (!resp.ok) return false;
    const json = (await resp.json()) as RigEsqueleticoJson;
    if (!json || !Array.isArray(json.ossos)) return false;

    const tarefas: Promise<void>[] = [];
    const ossos: OssoCarregado[] = json.ossos.map((o) => {
      const img = new Image();
      tarefas.push(
        new Promise((ok) => {
          img.onload = () => ok();
          img.onerror = () => ok();
          img.src = `${base}${id}/${o.arquivo}`;
        })
      );
      return { ...o, img, cache: new Map() };
    });

    await Promise.all(tarefas);

    const ossosPorNome = new Map<string, OssoCarregado>();
    for (const o of ossos) ossosPorNome.set(o.nome, o);
    const ordemDesenho = [...ossos].sort((a, b) => a.ordem - b.ordem);

    RIGS_ESQ.set(id, {
      id,
      tamanho: json.tamanho || 256,
      velocidadeRefPx: json.velocidadeRefPx ?? 106,
      ossos,
      ossosPorNome,
      ordemDesenho,
      clipes: json.clipes ?? {},
    });
    return true;
  } catch {
    return false;
  }
}

export async function carregarRigs(base = '/assets/rig/'): Promise<void> {
  const tarefas: Promise<unknown>[] = [];

  // 1) Carrega manifesto legado (caso exista) como reserva
  tarefas.push(
    fetch(`${base}rig.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then(async (man: ManifestoRigLegado | null) => {
        if (!man || !man.entidades) return;
        TAM_LEGADO = man.tamanho || 128;
        const imgs: Promise<void>[] = [];
        for (const [id, ent] of Object.entries(man.entidades)) {
          const partes: ParteCarregadaLegado[] = ent.partes.map((p) => {
            const img = new Image();
            imgs.push(
              new Promise((ok) => {
                img.onload = () => ok();
                img.onerror = () => ok();
                img.src = base + p.arquivo;
              })
            );
            return { ...p, img, cache: new Map() };
          });
          RIGS_LEGADO.set(id, partes);
        }
        await Promise.all(imgs);
      })
      .catch(() => {})
  );

  // 2) Carrega rigs esqueléticos 9A em paralelo
  for (const id of ENTIDADES_RIG_PADRAO) {
    tarefas.push(carregarRigEsqueletico(base, id));
  }

  await Promise.all(tarefas);
}

export function temRig(id: string): boolean {
  return RIGS_ESQ.has(id) || RIGS_LEGADO.has(id);
}

export function listarRigsDisponiveis(): string[] {
  const ids = new Set<string>([...RIGS_ESQ.keys(), ...RIGS_LEGADO.keys()]);
  return Array.from(ids);
}

export function listarClipesDoRig(id: string): string[] {
  const rig = RIGS_ESQ.get(id);
  if (rig) return Object.keys(rig.clipes);
  return ['parado', 'andar', 'atacar', 'conjurar', 'dano', 'morrer'];
}

export function obterDuracaoClipe(id: string, clipe: string): number {
  const rig = RIGS_ESQ.get(id);
  const nome = normalizarNomeClipe(clipe as AnimRig);
  return rig?.clipes[nome]?.duracao ?? 0.6;
}

interface PoseOsso {
  r: number;
  dx: number;
  dy: number;
  sx: number;
  sy: number;
}

function avaliarTrilhaOsso(
  quadros: QuadroChaveOsso[] | undefined,
  tNorm: number
): PoseOsso {
  if (!quadros || quadros.length === 0) {
    return { r: 0, dx: 0, dy: 0, sx: 1, sy: 1 };
  }
  if (quadros.length === 1 || tNorm <= quadros[0].t) {
    const q = quadros[0];
    return {
      r: q.r ?? 0,
      dx: q.dx ?? 0,
      dy: q.dy ?? 0,
      sx: q.sx ?? 1,
      sy: q.sy ?? 1,
    };
  }
  const ultimo = quadros[quadros.length - 1];
  if (tNorm >= ultimo.t) {
    return {
      r: ultimo.r ?? 0,
      dx: ultimo.dx ?? 0,
      dy: ultimo.dy ?? 0,
      sx: ultimo.sx ?? 1,
      sy: ultimo.sy ?? 1,
    };
  }

  for (let i = 0; i < quadros.length - 1; i += 1) {
    const a = quadros[i];
    const b = quadros[i + 1];
    if (tNorm >= a.t && tNorm <= b.t) {
      const span = Math.max(0.0001, b.t - a.t);
      const u = aplicarEasing((tNorm - a.t) / span, b.easing ?? a.easing);
      const lerp = (v0: number, v1: number) => v0 + (v1 - v0) * u;
      return {
        r: lerp(a.r ?? 0, b.r ?? 0),
        dx: lerp(a.dx ?? 0, b.dx ?? 0),
        dy: lerp(a.dy ?? 0, b.dy ?? 0),
        sx: lerp(a.sx ?? 1, b.sx ?? 1),
        sy: lerp(a.sy ?? 1, b.sy ?? 1),
      };
    }
  }
  return { r: 0, dx: 0, dy: 0, sx: 1, sy: 1 };
}

function rasterizarOsso(
  o: OssoCarregado,
  tamanhoCanvas: number,
  aditivo = false
): HTMLCanvasElement {
  const chaveNum = Math.max(32, Math.round(tamanhoCanvas / 8) * 8);
  const chave = `${chaveNum}:${aditivo ? 'add' : 'n'}`;
  let c = o.cache.get(chave);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = chaveNum;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(o.img, 0, 0, chaveNum, chaveNum);
    o.cache.set(chave, c);
  }
  return c;
}

export interface EstadoMola {
  capaAng: number;
  cabeloAng: number;
}

export interface DesenhoEntidade {
  id: string;
  x: number;
  y: number;
  altura: number;
  anim: AnimRig;
  t: number; // segundos desde início da anim atual
  animAnterior?: AnimRig;
  tAnterior?: number;
  mistura?: number; // 0..1 (1 = 100% anim atual)
  viradoEsquerda?: boolean;
  duracaoAtaque?: number;
  velocidadePxPorSeg?: number;
  alpha?: number;
  flashBranco?: number; // 0..1
  mola?: EstadoMola;
  mostrarOssos?: boolean;
  rastroCor?: string;
}

let canvasFlash: HTMLCanvasElement | null = null;
function obterCanvasFlash(altura: number): HTMLCanvasElement {
  if (!canvasFlash) canvasFlash = document.createElement('canvas');
  const n = Math.max(16, Math.ceil(altura));
  if (canvasFlash.width !== n) {
    canvasFlash.width = canvasFlash.height = n;
  }
  return canvasFlash;
}

interface Matriz2D {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

function multMatriz(m1: Matriz2D, m2: Matriz2D): Matriz2D {
  return {
    a: m1.a * m2.a + m1.c * m2.b,
    b: m1.b * m2.a + m1.d * m2.b,
    c: m1.a * m2.c + m1.c * m2.d,
    d: m1.b * m2.c + m1.d * m2.d,
    e: m1.a * m2.e + m1.c * m2.f + m1.e,
    f: m1.b * m2.e + m1.d * m2.f + m1.f,
  };
}

function calcularMatrizesOssos(
  rig: RigEsqueleticoCarregado,
  d: DesenhoEntidade
): {
  matrizes: Map<string, Matriz2D>;
  tNormAtual: number;
  clipeAtualDef: ClipeDefinicao | undefined;
} {
  const nomeAtual = normalizarNomeClipe(d.anim);
  const clipeAtual = rig.clipes[nomeAtual] ?? rig.clipes['parado'];
  const durAtual =
    nomeAtual === 'atacar' && d.duracaoAtaque
      ? d.duracaoAtaque
      : clipeAtual?.duracao ?? 0.6;

  let tAtualEfetivo = Math.max(0, d.t);
  if (nomeAtual === 'andar' && d.velocidadePxPorSeg !== undefined) {
    const fatorVel = Math.max(
      0.35,
      d.velocidadePxPorSeg / Math.max(20, rig.velocidadeRefPx)
    );
    tAtualEfetivo *= fatorVel;
  }

  const rawNorm = tAtualEfetivo / Math.max(0.05, durAtual);
  const tNormAtual =
    clipeAtual?.loop !== false ? rawNorm % 1 : Math.min(1, rawNorm);

  const mistura = d.mistura ?? 1;
  const temMistura =
    mistura < 1 && d.animAnterior !== undefined && d.tAnterior !== undefined;
  const nomeAnt = temMistura ? normalizarNomeClipe(d.animAnterior!) : nomeAtual;
  const clipeAnt = temMistura
    ? rig.clipes[nomeAnt] ?? rig.clipes['parado']
    : undefined;
  const durAnt = clipeAnt?.duracao ?? 0.6;
  const rawAnt = (d.tAnterior ?? 0) / Math.max(0.05, durAnt);
  const tNormAnt =
    clipeAnt?.loop !== false ? rawAnt % 1 : Math.min(1, rawAnt);

  const poses = new Map<string, PoseOsso>();
  for (const osso of rig.ossos) {
    const pAtual = avaliarTrilhaOsso(clipeAtual?.ossos[osso.nome], tNormAtual);
    let pose = pAtual;
    if (temMistura && clipeAnt) {
      const pAnt = avaliarTrilhaOsso(clipeAnt.ossos[osso.nome], tNormAnt);
      const u = mistura;
      pose = {
        r: pAnt.r + (pAtual.r - pAnt.r) * u,
        dx: pAnt.dx + (pAtual.dx - pAnt.dx) * u,
        dy: pAnt.dy + (pAtual.dy - pAnt.dy) * u,
        sx: pAnt.sx + (pAtual.sx - pAnt.sx) * u,
        sy: pAnt.sy + (pAtual.sy - pAnt.sy) * u,
      };
    }

    // Movimento secundário por mola para capa e cabelo
    if (d.mola && osso.mola === 'capa') {
      pose = { ...pose, r: pose.r + d.mola.capaAng };
    } else if (d.mola && osso.mola === 'cabelo') {
      pose = { ...pose, r: pose.r + d.mola.cabeloAng };
    }
    poses.set(osso.nome, pose);
  }

  const matrizes = new Map<string, Matriz2D>();
  const resolver = (nome: string): Matriz2D => {
    const pronta = matrizes.get(nome);
    if (pronta) return pronta;
    const osso = rig.ossosPorNome.get(nome);
    if (!osso) return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

    const pai = osso.pai ? rig.ossosPorNome.get(osso.pai) : undefined;
    const mPai: Matriz2D = pai
      ? resolver(pai.nome)
      : { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

    const px = osso.pivo[0] - (pai ? pai.pivo[0] : 0);
    const py = osso.pivo[1] - (pai ? pai.pivo[1] : 0);
    const pose = poses.get(nome) ?? { r: 0, dx: 0, dy: 0, sx: 1, sy: 1 };
    const rad = (pose.r * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const mLocal: Matriz2D = {
      a: cos * pose.sx,
      b: sin * pose.sx,
      c: -sin * pose.sy,
      d: cos * pose.sy,
      e: px + pose.dx,
      f: py + pose.dy,
    };

    const mGlobal = multMatriz(mPai, mLocal);
    matrizes.set(nome, mGlobal);
    return mGlobal;
  };

  for (const osso of rig.ossos) {
    resolver(osso.nome);
  }

  return { matrizes, tNormAtual, clipeAtualDef: clipeAtual };
}

function desenharRigEsqueletico(
  ctx: CanvasRenderingContext2D,
  rig: RigEsqueleticoCarregado,
  d: DesenhoEntidade
): boolean {
  const TAM = rig.tamanho;
  const k = d.altura / TAM;
  const nomeNorm = normalizarNomeClipe(d.anim);
  const morte = nomeNorm === 'morrer' ? Math.min(1, d.t / 0.3) : 0;

  const { matrizes, tNormAtual, clipeAtualDef } = calcularMatrizesOssos(rig, d);

  ctx.save();
  // Sombra suave no chão
  const raioSombra = d.altura * 0.34 * (1 - morte * 0.5);
  const gradSombra = ctx.createRadialGradient(
    d.x,
    d.y,
    1,
    d.x,
    d.y,
    Math.max(4, raioSombra)
  );
  gradSombra.addColorStop(0, `rgba(13, 11, 18, ${(d.alpha ?? 1) * 0.5})`);
  gradSombra.addColorStop(1, 'rgba(13, 11, 18, 0)');
  ctx.fillStyle = gradSombra;
  ctx.beginPath();
  ctx.ellipse(
    d.x,
    d.y,
    Math.max(4, raioSombra),
    Math.max(2, d.altura * 0.11),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.globalAlpha = (d.alpha ?? 1) * (1 - morte);
  ctx.translate(d.x, d.y);
  if (d.viradoEsquerda) ctx.scale(-1, 1);
  ctx.translate((-TAM * k) / 2, -TAM * k * 0.9);

  // Rastro curvo da arma no golpe
  const jan = clipeAtualDef?.rastroArma;
  if (
    nomeNorm === 'atacar' &&
    jan &&
    tNormAtual >= jan[0] &&
    tNormAtual <= jan[1]
  ) {
    const pRastro = (tNormAtual - jan[0]) / Math.max(0.01, jan[1] - jan[0]);
    ctx.save();
    ctx.scale(k, k);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = d.rastroCor ?? 'rgba(225, 236, 255, 0.72)';
    ctx.lineWidth = 10 * (1 - pRastro * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(136, 132, 74, -Math.PI * 0.55, -Math.PI * 0.55 + Math.PI * 0.95 * pRastro);
    ctx.stroke();
    ctx.restore();
  }

  const alvo = d.flashBranco ? obterCanvasFlash(d.altura) : null;
  const g = alvo ? alvo.getContext('2d')! : ctx;
  if (alvo) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, alvo.width, alvo.height);
  }

  for (const osso of rig.ordemDesenho) {
    const m = matrizes.get(osso.nome);
    if (!m) continue;
    const imgRaster = rasterizarOsso(osso, d.altura, osso.aditivo);
    g.save();
    if (!alvo && osso.aditivo) {
      g.globalCompositeOperation = 'lighter';
    }
    g.transform(
      m.a * k,
      m.b * k,
      m.c * k,
      m.d * k,
      m.e * k,
      m.f * k
    );
    g.drawImage(imgRaster, -osso.pivo[0], -osso.pivo[1], TAM, TAM);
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

  // Overlay de ossos e pivôs (tela ?rig)
  if (d.mostrarOssos) {
    ctx.save();
    ctx.scale(k, k);
    for (const osso of rig.ossos) {
      const m = matrizes.get(osso.nome);
      if (!m) continue;
      if (osso.pai) {
        const mPai = matrizes.get(osso.pai);
        if (mPai) {
          ctx.strokeStyle = '#5fd3f5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(mPai.e, mPai.f);
          ctx.lineTo(m.e, m.f);
          ctx.stroke();
        }
      }
      ctx.fillStyle = osso.mola ? '#ff7a2e' : '#ffd75e';
      ctx.beginPath();
      ctx.arc(m.e, m.f, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
  return true;
}

// Fallback legado (Etapa 8)
function rasterizadaLegado(
  p: ParteCarregadaLegado,
  pxTela: number
): HTMLCanvasElement {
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

function poseDoPapelLegado(
  papel: string,
  anim: string,
  t: number,
  duracaoAtaque = 0.6
) {
  const s = Math.sin;
  const PI = Math.PI;
  let r = 0,
    dx = 0,
    dy = 0,
    sx = 1,
    sy = 1;
  if (anim === 'parado' || anim === 'dano') {
    const b = s((t * 2 * PI) / 1.6);
    if (papel === 'cabeca') dy = b * 1.2;
    if (papel === 'braco-esq') r = b * 3;
    if (papel === 'braco-dir') r = -b * 3;
    if (papel === 'corpo-gel') {
      sy = 1 - (0.05 * (b + 1)) / 2;
      sx = 1 + (0.04 * (b + 1)) / 2;
    }
    if (papel === 'chapeu') dy = b * 1.5;
  }
  if (anim === 'andar') {
    const w = s((t * 2 * PI) / 0.5);
    if (papel === 'perna-esq') r = 24 * w;
    if (papel === 'perna-dir') r = -24 * w;
    if (papel === 'braco-esq') r = -20 * w;
    if (papel === 'braco-dir') r = 20 * w;
    if (papel === 'cabeca' || papel === 'corpo' || papel === 'chapeu') {
      dy = -2.5 * Math.abs(w);
    }
    if (papel === 'cabeca') r = 3 * w;
    if (papel === 'corpo-gel') {
      sy = 1 - 0.12 * Math.abs(w);
      sx = 1 + 0.1 * Math.abs(w);
    }
    if (papel === 'cauda') r = 18 * w;
  }
  if (anim === 'atacar' || anim === 'conjurar') {
    const f = Math.min(1, t / duracaoAtaque);
    if (papel === 'braco-dir') {
      r =
        f < 0.35
          ? -75 * (f / 0.35)
          : f < 0.5
            ? -75 + 135 * ((f - 0.35) / 0.15)
            : 60 * (1 - (f - 0.5) / 0.5);
    }
    if (papel === 'braco-esq') r = 15 * s(f * PI);
    if ((papel === 'corpo' || papel === 'cabeca') && f > 0.3 && f < 0.7) {
      r = 8 * s(((f - 0.3) / 0.4) * PI);
    }
    if (papel === 'cabeca' && f > 0.35) {
      dx = 4 * s(((f - 0.35) / 0.65) * PI);
    }
    if (papel === 'corpo-gel') {
      sy =
        f < 0.5
          ? 1 - 0.25 * s(f * PI)
          : 1 + 0.15 * s((f - 0.5) * 2 * PI);
      sx = 2 - sy;
    }
    if (papel === 'chapeu') dy = -6 * s(f * PI);
  }
  if (papel === 'asa-esq' || papel === 'asa-dir') {
    const a = s((t * 2 * PI) / 0.18) * 28;
    r = papel === 'asa-esq' ? a : -a;
  }
  if (papel === 'orbita') r = (t * 40) % 360;
  if (papel === 'flutuar' || papel === 'olho' || papel === 'orbita') {
    dy += s((t * 2 * PI) / 1.4) * 3;
  }
  if (papel === 'olho') dx += s(t * 1.3) * 3;
  return { r, dx, dy, sx, sy };
}

export function desenharEntidade(
  ctx: CanvasRenderingContext2D,
  d: DesenhoEntidade
): boolean {
  const rigEsq = RIGS_ESQ.get(d.id);
  if (rigEsq) {
    return desenharRigEsqueletico(ctx, rigEsq, d);
  }

  const partes = RIGS_LEGADO.get(d.id);
  if (!partes) return false;
  const k = d.altura / TAM_LEGADO;
  const nomeNorm = normalizarNomeClipe(d.anim);
  const morte = nomeNorm === 'morrer' ? Math.min(1, d.t / 0.3) : 0;

  ctx.save();
  ctx.globalAlpha = (d.alpha ?? 1) * (1 - morte);
  ctx.translate(d.x, d.y);
  if (morte) ctx.scale(1 - 0.5 * morte, 1 - 0.5 * morte);
  if (d.viradoEsquerda) ctx.scale(-1, 1);
  ctx.translate((-TAM_LEGADO * k) / 2, -TAM_LEGADO * k * 0.92);

  const alvo = d.flashBranco ? obterCanvasFlash(d.altura) : null;
  const g = alvo ? alvo.getContext('2d')! : ctx;
  if (alvo) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, alvo.width, alvo.height);
  }

  const animBase = nomeNorm === 'morrer' ? 'dano' : nomeNorm;
  for (const p of partes) {
    const pose = poseDoPapelLegado(p.papel, animBase, d.t, d.duracaoAtaque);
    const [px, py] = p.pivo;
    const img = rasterizadaLegado(p, d.altura);
    g.save();
    g.scale(k, k);
    g.translate(pose.dx + px, pose.dy + py);
    g.rotate((pose.r * Math.PI) / 180);
    g.scale(pose.sx, pose.sy);
    g.translate(-px, -py);
    g.drawImage(img, 0, 0, TAM_LEGADO, TAM_LEGADO);
    g.restore();
  }
  if (alvo) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = d.flashBranco!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, alvo.width, alvo.height);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    ctx.drawImage(alvo, 0, 0, TAM_LEGADO * k, TAM_LEGADO * k);
  }
  ctx.restore();
  return true;
}
