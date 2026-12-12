import type { AnimRig, EstadoMola } from './rig';

export interface EntidadeVisual {
  chave: string;
  spriteId: string;
  x: number;
  y: number;
  anim: AnimRig;
  inicioAnimSeg: number;
  animAnterior: AnimRig;
  inicioAnimAnteriorSeg: number;
  inicioTransicaoMs: number;
  duracaoAtaqueSeg: number;
  velocidadePxPorSeg: number;
  viradoEsquerda: boolean;
  flashAteMs: number;
  defasagemSeg: number;
  ultimaPosX: number;
  ultimaPosY: number;
  ultimoUpdateMs: number;
  capaAng: number;
  capaVel: number;
  cabeloAng: number;
  cabeloVel: number;
  ultimoCicloPasso: number;
}

const DURACAO_MISTURA_MS = 120;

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
      const agoraSeg = agoraMs / 1000;
      ent = {
        chave,
        spriteId,
        x,
        y,
        anim: 'parado',
        inicioAnimSeg: agoraSeg,
        animAnterior: 'parado',
        inicioAnimAnteriorSeg: agoraSeg,
        inicioTransicaoMs: 0,
        duracaoAtaqueSeg: 0.48,
        velocidadePxPorSeg: 106,
        viradoEsquerda: false,
        flashAteMs: 0,
        defasagemSeg: Math.random() * 1.6,
        ultimaPosX: x,
        ultimaPosY: y,
        ultimoUpdateMs: agoraMs,
        capaAng: 0,
        capaVel: 0,
        cabeloAng: 0,
        cabeloVel: 0,
        ultimoCicloPasso: -1,
      };
      this.entidades.set(chave, ent);
    } else {
      ent.spriteId = spriteId;
    }
    return ent;
  }

  private trocarAnim(
    ent: EntidadeVisual,
    novaAnim: AnimRig,
    agoraMs: number
  ): void {
    if (ent.anim === novaAnim) return;
    ent.animAnterior = ent.anim;
    ent.inicioAnimAnteriorSeg = ent.inicioAnimSeg;
    ent.inicioTransicaoMs = agoraMs;
    ent.anim = novaAnim;
    ent.inicioAnimSeg = agoraMs / 1000;
  }

  atualizarEntidade(
    chave: string,
    spriteId: string,
    x: number,
    y: number,
    alvoX: number,
    agoraMs: number,
    velocidadePxPorSeg = 106
  ): { ent: EntidadeVisual; emitiuPasso: boolean } {
    const ent = this.obterOuCriar(chave, spriteId, x, y, agoraMs);
    const agoraSeg = agoraMs / 1000;
    const dtSeg = Math.max(
      0.001,
      Math.min(0.1, (agoraMs - ent.ultimoUpdateMs) / 1000)
    );
    ent.ultimoUpdateMs = agoraMs;
    ent.velocidadePxPorSeg = velocidadePxPorSeg;

    if (
      (ent.anim === 'atacando' || ent.anim === 'conjurar') &&
      agoraSeg - ent.inicioAnimSeg >= ent.duracaoAtaqueSeg
    ) {
      this.trocarAnim(ent, 'parado', agoraMs);
    }

    const dx = x - ent.ultimaPosX;
    const dy = y - ent.ultimaPosY;
    const moveu = Math.hypot(dx, dy) > 0.05;

    if (
      ent.anim !== 'atacando' &&
      ent.anim !== 'conjurar' &&
      ent.anim !== 'morrendo'
    ) {
      if (moveu && ent.anim !== 'andando') {
        this.trocarAnim(ent, 'andando', agoraMs);
      } else if (!moveu && ent.anim === 'andando') {
        this.trocarAnim(ent, 'parado', agoraMs);
      }
    }

    if (Math.abs(alvoX - x) > 1) {
      ent.viradoEsquerda = alvoX < x;
    }

    // Física de mola secundária para capa e cabelo
    const vxRel = (dx / dtSeg) * (ent.viradoEsquerda ? -1 : 1);
    const alvoCapa = Math.max(-22, Math.min(26, -vxRel * 0.18));
    const alvoCabelo = Math.max(-18, Math.min(20, -vxRel * 0.14));

    const k = 140;
    const amort = 10;
    const accCapa = (alvoCapa - ent.capaAng) * k - ent.capaVel * amort;
    ent.capaVel += accCapa * dtSeg;
    ent.capaAng += ent.capaVel * dtSeg;

    const accCab = (alvoCabelo - ent.cabeloAng) * (k * 1.2) - ent.cabeloVel * amort;
    ent.cabeloVel += accCab * dtSeg;
    ent.cabeloAng += ent.cabeloVel * dtSeg;

    // Poeira a cada passo sincronizada com a velocidade real
    let emitiuPasso = false;
    if (ent.anim === 'andando') {
      const fatorVel = Math.max(0.35, velocidadePxPorSeg / 106);
      const tWalk =
        ((agoraSeg - ent.inicioAnimSeg + ent.defasagemSeg) * fatorVel) / 0.52;
      const passoIdx = Math.floor(tWalk * 2);
      if (passoIdx !== ent.ultimoCicloPasso) {
        ent.ultimoCicloPasso = passoIdx;
        emitiuPasso = true;
      }
    } else {
      ent.ultimoCicloPasso = -1;
    }

    ent.x = x;
    ent.y = y;
    ent.ultimaPosX = x;
    ent.ultimaPosY = y;
    return { ent, emitiuPasso };
  }

  iniciarAtaque(
    chave: string,
    duracaoMs: number,
    alvoX: number,
    agoraMs: number,
    isSkill = false
  ): void {
    const ent = this.entidades.get(chave);
    if (!ent || ent.anim === 'morrendo') return;
    this.trocarAnim(ent, isSkill ? 'conjurar' : 'atacando', agoraMs);
    ent.duracaoAtaqueSeg = Math.max(0.18, duracaoMs / 1000);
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
      animAnterior: existente?.anim ?? 'parado',
      inicioAnimAnteriorSeg: existente?.inicioAnimSeg ?? agoraSeg,
      inicioTransicaoMs: agoraMs,
      duracaoAtaqueSeg: 0.4,
      velocidadePxPorSeg: 106,
      viradoEsquerda: existente?.viradoEsquerda ?? false,
      flashAteMs: 0,
      defasagemSeg: existente?.defasagemSeg ?? 0,
      ultimaPosX: x,
      ultimaPosY: y,
      ultimoUpdateMs: agoraMs,
      capaAng: existente?.capaAng ?? 0,
      capaVel: 0,
      cabeloAng: existente?.cabeloAng ?? 0,
      cabeloVel: 0,
      ultimoCicloPasso: -1,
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
    if (
      ent.anim === 'atacando' ||
      ent.anim === 'conjurar' ||
      ent.anim === 'morrendo'
    ) {
      return dec;
    }
    return dec + ent.defasagemSeg;
  }

  obterTempoAnteriorSeg(ent: EntidadeVisual, agoraMs: number): number {
    return Math.max(0, agoraMs / 1000 - ent.inicioAnimAnteriorSeg);
  }

  obterMistura(ent: EntidadeVisual, agoraMs: number): number {
    if (ent.inicioTransicaoMs <= 0) return 1;
    return Math.max(
      0,
      Math.min(1, (agoraMs - ent.inicioTransicaoMs) / DURACAO_MISTURA_MS)
    );
  }

  obterMola(ent: EntidadeVisual): EstadoMola {
    return {
      capaAng: ent.capaAng,
      cabeloAng: ent.cabeloAng,
    };
  }

  obterFlashBranco(ent: EntidadeVisual, agoraMs: number): number {
    if (agoraMs >= ent.flashAteMs) return 0;
    return Math.max(0, Math.min(1, (ent.flashAteMs - agoraMs) / 120));
  }
}
