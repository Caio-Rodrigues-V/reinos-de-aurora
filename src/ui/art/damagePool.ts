export interface NumeroDanoItem {
  ativo: boolean;
  inicioMs: number;
  duracaoMs: number;
  x: number;
  y: number;
  vx: number;
  texto: string;
  cor: string;
  grande: boolean;
}

const POOL_TAMANHO = 64;

export class PoolNumerosDano {
  private readonly pool: NumeroDanoItem[] = [];
  private indiceEmpilhamento = 0;

  constructor() {
    for (let i = 0; i < POOL_TAMANHO; i += 1) {
      this.pool.push({
        ativo: false,
        inicioMs: 0,
        duracaoMs: 900,
        x: 0,
        y: 0,
        vx: 0,
        texto: '',
        cor: '#fbf6ea',
        grande: false,
      });
    }
  }

  spawn(
    x: number,
    y: number,
    texto: string,
    cor: string,
    agoraMs: number,
    grande = false
  ): void {
    let slot = this.pool.find((item) => !item.ativo);
    if (!slot) {
      slot = this.pool[0];
    }

    const desloc = (this.indiceEmpilhamento % 4) - 1.5;
    this.indiceEmpilhamento += 1;

    slot.ativo = true;
    slot.inicioMs = agoraMs;
    slot.duracaoMs = 900;
    slot.x = x + desloc * 6;
    slot.y = y - (this.indiceEmpilhamento % 3) * 8;
    slot.vx = desloc * 10;
    slot.texto = texto;
    slot.cor = cor;
    slot.grande = grande;
  }

  atualizarEDesenhar(
    ctx: CanvasRenderingContext2D,
    agoraMs: number,
    camX: number,
    camY: number
  ): void {
    ctx.save();
    ctx.textAlign = 'center';

    for (const item of this.pool) {
      if (!item.ativo) continue;
      const dec = agoraMs - item.inicioMs;
      if (dec < 0) continue;
      if (dec >= item.duracaoMs) {
        item.ativo = false;
        continue;
      }

      const t = dec / item.duracaoMs; // 0..1
      // Arco clássico: sobe forte até t=0.35, depois cai levemente
      const arcoY = -28 * Math.sin(Math.min(1, t * 1.25) * Math.PI) + t * 10;
      const px = item.x + item.vx * t - camX;
      const py = item.y + arcoY - camY;

      // Cresce rápido no início e encolhe suavemente
      const escala =
        t < 0.2 ? 0.8 + (t / 0.2) * 0.45 : 1.25 - ((t - 0.2) / 0.8) * 0.35;
      const tamanhoBase = item.grande ? 18 : 14;
      const fontSize = Math.max(11, Math.round(tamanhoBase * escala));

      ctx.globalAlpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
      ctx.font = `800 ${fontSize}px "Nunito", "Nunito Sans", system-ui, sans-serif`;

      ctx.strokeStyle = '#1a1426';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 0;
      ctx.strokeText(item.texto, Math.round(px), Math.round(py));
      ctx.shadowColor = item.cor;
      ctx.shadowBlur = 8;
      ctx.fillStyle = item.cor;
      ctx.fillText(item.texto, Math.round(px), Math.round(py));
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }
}
