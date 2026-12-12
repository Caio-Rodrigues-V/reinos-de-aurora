import type { AnimRig } from './rig';

export type Direcao8 = 'S' | 'SE' | 'E' | 'NE' | 'N' | 'NW' | 'W' | 'SW';

interface AnimacaoJson {
  arquivo: string;
  linhas: number;
  colunas: number;
  duracaoQuadroMs: number;
  loop: boolean;
}

interface PersonagemAnimacoesJson {
  id: string;
  quadroLargura: number;
  quadroAltura: number;
  baselineY: number;
  direcoes: Direcao8[];
  animacoes: Record<string, AnimacaoJson>;
}

interface SheetCarregada {
  meta: PersonagemAnimacoesJson;
  imagens: Map<string, HTMLImageElement>;
}

const SHEETS = new Map<string, SheetCarregada>();
const IDS_COM_SPRITESHEET = ['espadachim', 'aprendiz'];

export async function carregarSpritesheets8Dir(
  base = '/assets/personagens/'
): Promise<void> {
  await Promise.all(
    IDS_COM_SPRITESHEET.map(async (id) => {
      try {
        const resp = await fetch(`${base}${id}/animacoes.json`);
        if (!resp.ok) return;
        const meta = (await resp.json()) as PersonagemAnimacoesJson;
        const imagens = new Map<string, HTMLImageElement>();
        const tarefas: Promise<void>[] = [];
        for (const [animNome, cfg] of Object.entries(meta.animacoes)) {
          const img = new Image();
          tarefas.push(
            new Promise((ok) => {
              img.onload = () => ok();
              img.onerror = () => ok();
              img.src = `${base}${id}/${cfg.arquivo}`;
            })
          );
          imagens.set(animNome, img);
        }
        await Promise.all(tarefas);
        SHEETS.set(id, { meta, imagens });
      } catch {
        // Fallback para rig esquelético se não existir
      }
    })
  );
}

export function calcularDirecao8(dx: number, dy: number): Direcao8 {
  if (Math.hypot(dx, dy) < 0.01) return 'S';
  // 0 rad = E (+x), +PI/2 = S (+y), PI = W (-x), -PI/2 = N (-y)
  const ang = Math.atan2(dy, dx);
  const octante = Math.round((ang / Math.PI) * 4);
  switch (octante) {
    case 0:
      return 'E';
    case 1:
      return 'SE';
    case 2:
      return 'S';
    case 3:
      return 'SW';
    case 4:
    case -4:
      return 'W';
    case -3:
      return 'NW';
    case -2:
      return 'N';
    case -1:
      return 'NE';
    default:
      return 'S';
  }
}

function mapearNomeAnim(anim: AnimRig): string {
  if (anim === 'andando' || anim === 'andar') return 'andar';
  if (anim === 'atacando' || anim === 'atacar' || anim === 'conjurar') {
    return 'atacar';
  }
  if (anim === 'morrendo' || anim === 'morrer') return 'morrer';
  if (anim === 'dano') return 'dano';
  return 'parado';
}

export interface OpcoesDesenho8Dir {
  id: string;
  x: number;
  y: number;
  alturaMundo: number;
  anim: AnimRig;
  tempoAnimSeg: number;
  direcao: Direcao8;
  alpha?: number;
  flashBranco?: number;
}

export function desenharSpritesheet8Dir(
  ctx: CanvasRenderingContext2D,
  op: OpcoesDesenho8Dir
): boolean {
  const sheet = SHEETS.get(op.id);
  if (!sheet) return false;

  const animNome = mapearNomeAnim(op.anim);
  const cfg = sheet.meta.animacoes[animNome] ?? sheet.meta.animacoes['parado'];
  const img =
    sheet.imagens.get(animNome) ?? sheet.imagens.get('parado');
  if (!cfg || !img || !img.complete || img.naturalWidth === 0) return false;

  const rowIdx = Math.max(0, sheet.meta.direcoes.indexOf(op.direcao));
  const quadroIdxBruto = Math.floor(
    (Math.max(0, op.tempoAnimSeg) * 1000) / Math.max(30, cfg.duracaoQuadroMs)
  );
  const colIdx = cfg.loop
    ? quadroIdxBruto % cfg.colunas
    : Math.min(cfg.colunas - 1, quadroIdxBruto);

  const qw = sheet.meta.quadroLargura;
  const qh = sheet.meta.quadroAltura;
  const escala = op.alturaMundo / qh;
  const dw = qw * escala;
  const dh = qh * escala;
  const baselineFrac = sheet.meta.baselineY / qh;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (op.alpha !== undefined) {
    ctx.globalAlpha = Math.max(0, Math.min(1, op.alpha));
  }

  // Sombra suave sob os pés
  ctx.fillStyle = 'rgba(13, 11, 18, 0.45)';
  ctx.beginPath();
  ctx.ellipse(op.x, op.y, dw * 0.24, Math.max(2, dh * 0.08), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.drawImage(
    img,
    colIdx * qw,
    rowIdx * qh,
    qw,
    qh,
    op.x - dw / 2,
    op.y - dh * baselineFrac,
    dw,
    dh
  );

  ctx.restore();
  return true;
}
