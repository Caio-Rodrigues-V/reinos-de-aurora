import type { AnimRig } from './rig';

export interface EntidadeVisual {
  chave: string;
  spriteId: string;
  x: number;
  y: number;
  anim: AnimRig;
  inicioAnimSeg: number;
  duracaoAtaqueSeg: number;
  viradoEsquerda: boolean;
  flashAteMs: number;
  defasagemSeg: number;
  ultimaPosX: number;
  ultimaPosY: number;
}

export class GerenciadorEntidadesVisuais {
  private readonly entidades = new Map<string, EntidadeVisual>();
  private readonly morrendo = new Map<string, EntidadeVisual>();

  limpar(): void {
    this.entidades.clear();
    this.morrendo.clear();
  }

  private obterOuCriar(
    chave: string,
    spriteId: string,
    x: number,
    y: number,
    agoraMs: number
  ): EntidadeVisual {
    let ent = this.entidades.get(chave);
    if (!ent) {
      ent = {
        chave,
        spriteId,
        x,
        y,
        anim: 'parado',
        inicioAnimSeg: agoraMs / 1000,
        duracaoAtaqueSeg: 0.4,
        viradoEsquerda: false,
        flashAteMs: 0,
        defasagemSeg: Math.random() * 1.6,
        ultimaPosX: x,
        ultimaPosY: y,
      };
      this.entidades.set(chave, ent);
    } else {
      ent.spriteId = spriteId;
    }
    return ent;
  }

  atualizarEntidade(
    chave: string,
    spriteId: string,
    x: number,
    y: number,
    alvoX: number,
    agoraMs: number
  ): EntidadeVisual {
    const ent = this.obterOuCriar(chave, spriteId, x, y, agoraMs);
    const agoraSeg = agoraMs / 1000;

    if (
      ent.anim === 'atacando' &&
      agoraSeg - ent.inicioAnimSeg >= ent.duracaoAtaqueSeg
    ) {
      ent.anim = 'parado';
      ent.inicioAnimSeg = agoraSeg;
    }

    const moveu = Math.hypot(x - ent.ultimaPosX, y - ent.ultimaPosY) > 0.05;
    if (ent.anim !== 'atacando' && ent.anim !== 'morrendo') {
      if (moveu && ent.anim !== 'andando') {
        ent.anim = 'andando';
        ent.inicioAnimSeg = agoraSeg;
      } else if (!moveu && ent.anim === 'andando') {
        ent.anim = 'parado';
        ent.inicioAnimSeg = agoraSeg;
      }
    }

    if (Math.abs(alvoX - x) > 1) {
      ent.viradoEsquerda = alvoX < x;
    }

    ent.x = x;
    ent.y = y;
    ent.ultimaPosX = x;
    ent.ultimaPosY = y;
    return ent;
  }

  iniciarAtaque(
    chave: string,
    duracaoMs: number,
    alvoX: number,
    agoraMs: number
  ): void {
    const ent = this.entidades.get(chave);
    if (!ent || ent.anim === 'morrendo') return;
    ent.anim = 'atacando';
    ent.inicioAnimSeg = agoraMs / 1000;
    ent.duracaoAtaqueSeg = Math.max(0.15, duracaoMs / 1000);
    if (Math.abs(alvoX - ent.x) > 1) {
      ent.viradoEsquerda = alvoX < ent.x;
    }
  }

  aplicarDano(chave: string, agoraMs: number): void {
    const ent = this.entidades.get(chave);
    if (!ent) return;
    ent.flashAteMs = agoraMs + 120;
  }

  iniciarMorte(
    uid: number,
    spriteId: string,
    x: number,
    y: number,
    agoraMs: number
  ): void {
    const chave = `monstro:${uid}`;
    const existente = this.entidades.get(chave);
    this.entidades.delete(chave);
    const agoraSeg = agoraMs / 1000;
    this.morrendo.set(chave, {
      chave,
      spriteId: existente?.spriteId ?? spriteId,
      x: existente?.x ?? x,
      y: existente?.y ?? y,
      anim: 'morrendo',
      inicioAnimSeg: agoraSeg,
      duracaoAtaqueSeg: 0.4,
      viradoEsquerda: existente?.viradoEsquerda ?? false,
      flashAteMs: 0,
      defasagemSeg: existente?.defasagemSeg ?? 0,
      ultimaPosX: x,
      ultimaPosY: y,
    });
  }

  obterMorrendoAtivos(agoraMs: number): EntidadeVisual[] {
    const agoraSeg = agoraMs / 1000;
    const ativos: EntidadeVisual[] = [];
    for (const [chave, ent] of this.morrendo) {
      if (agoraSeg - ent.inicioAnimSeg >= 0.3) {
        this.morrendo.delete(chave);
      } else {
        ativos.push(ent);
      }
    }
    return ativos;
  }

  obterTempoAnimSeg(ent: EntidadeVisual, agoraMs: number): number {
    const dec = Math.max(0, agoraMs / 1000 - ent.inicioAnimSeg);
    if (ent.anim === 'atacando' || ent.anim === 'morrendo') {
      return dec;
    }
    return dec + ent.defasagemSeg;
  }

  obterFlashBranco(ent: EntidadeVisual, agoraMs: number): number {
    if (agoraMs >= ent.flashAteMs) return 0;
    return Math.max(0, Math.min(1, (ent.flashAteMs - agoraMs) / 120));
  }
}
