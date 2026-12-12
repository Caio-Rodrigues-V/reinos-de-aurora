import {
  MAPA_ALTURA,
  MAPA_LARGURA,
  VIEW_ALTURA,
  VIEW_LARGURA,
  type EstadoCaca,
  type EventoVisualCombate,
} from '../../game/combat';
import { buscarMapaPorId } from '../../game/data/maps';
import type { Personagem } from '../../game/types';
import { TEMAS_MAPAS, obterCorMonstro, obterVisualClasse } from '../sprites';
import {
  desenharSprite,
  obterFundoMapaOffscreen,
  resolverSpriteClasse,
} from './atlas';
import { PoolNumerosDano } from './damagePool';
import { COR_RARIDADE_ICONE } from './icons';

interface GolpeAnimacao {
  inicioMs: number;
  duracaoMs: number;
  atrasoMs: number;
  atacanteX: number;
  atacanteY: number;
  alvoX: number;
  alvoY: number;
  alvoUid?: number;
  ehJogador: boolean;
  danoAplicado: boolean;
  texto: string;
  cor: string;
  grande: boolean;
  isCrit: boolean;
}

interface MorteAnimacao {
  uid: number;
  spriteId: string;
  x: number;
  y: number;
  inicioMs: number;
}

interface LootVoando {
  x: number;
  y: number;
  alvoX: number;
  alvoY: number;
  cor: string;
  inicioMs: number;
}

interface EntidadeOrdenavel {
  y: number;
  desenhar: () => void;
}

export class RenderizadorMapa60fps {
  private camX = 0;
  private camY = 0;
  private cameraInicializada = false;
  private ultimoDesenhoMs = 0;
  private ultimoEventoId = 0;
  private hitStopAteMs = 0;
  private tremorAteMs = 0;
  private skillTexto = '';
  private skillAteMs = 0;
  private levelUpAteMs = 0;

  private readonly poolDano = new PoolNumerosDano();
  private readonly golpes: GolpeAnimacao[] = [];
  private readonly flashMonstrosAteMs = new Map<number, number>();
  private readonly recuoMonstros = new Map<
    number,
    { dx: number; dy: number; ateMs: number }
  >();
  private readonly mortes: MorteAnimacao[] = [];
  private readonly lootsVoando: LootVoando[] = [];
  private readonly monstrosVivosAntes = new Set<number>();
  private readonly spawnFadeInicioMs = new Map<number, number>();

  private prefereMovimentoReduzido(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  limparParaNovoMapa(): void {
    this.cameraInicializada = false;
    this.ultimoDesenhoMs = 0;
    this.golpes.length = 0;
    this.mortes.length = 0;
    this.lootsVoando.length = 0;
    this.monstrosVivosAntes.clear();
    this.spawnFadeInicioMs.clear();
  }

  consumirEventos(estado: EstadoCaca, agoraMs: number): void {
    const reduzido = this.prefereMovimentoReduzido();

    // Detecta respawn de monstros para fade-in
    for (const m of estado.monstrosNoMapa) {
      if (m.vivo && !this.monstrosVivosAntes.has(m.uid)) {
        this.spawnFadeInicioMs.set(m.uid, agoraMs);
        this.monstrosVivosAntes.add(m.uid);
      } else if (!m.vivo) {
        this.monstrosVivosAntes.delete(m.uid);
      }
    }

    for (const ev of estado.eventosVisuais) {
      if (ev.id <= this.ultimoEventoId) continue;
      this.ultimoEventoId = ev.id;
      this.processarEvento(ev, agoraMs, reduzido);
    }
  }

  private processarEvento(
    ev: EventoVisualCombate,
    agoraMs: number,
    reduzido: boolean
  ): void {
    if (ev.habilidadeNome) {
      this.skillTexto = ev.habilidadeNome;
      this.skillAteMs = agoraMs + 850;
    }

    if (ev.tipo === 'nivel') {
      this.levelUpAteMs = agoraMs + 1400;
      this.poolDano.spawn(ev.x, ev.y, ev.texto, '#ffd75e', agoraMs, true);
      return;
    }

    if (ev.tipo === 'cura') {
      this.poolDano.spawn(ev.x, ev.y, ev.texto, '#8fdc5a', agoraMs, false);
      return;
    }

    if (ev.tipo === 'morte_monstro' && ev.spriteId) {
      this.mortes.push({
        uid: ev.alvoUid ?? 0,
        spriteId: ev.spriteId,
        x: ev.x,
        y: ev.y,
        inicioMs: agoraMs,
      });
      return;
    }

    if (ev.tipo === 'coleta') {
      this.lootsVoando.push({
        x: ev.x,
        y: ev.y,
        alvoX: ev.alvoX ?? ev.x,
        alvoY: ev.alvoY ?? ev.y,
        cor: COR_RARIDADE_ICONE[ev.raridade ?? 'comum'],
        inicioMs: agoraMs,
      });
      return;
    }

    const cor =
      ev.cor ??
      (ev.tipo === 'critico'
        ? '#ffd75e'
        : ev.tipo === 'dano_recebido'
          ? '#e8505b'
          : ev.tipo === 'erro'
            ? '#5fd3f5'
            : '#fbf6ea');

    if (ev.atacanteX !== undefined && ev.alvoX !== undefined) {
      const dur = ev.duracaoGolpeMs ?? 360;
      this.golpes.push({
        inicioMs: agoraMs,
        duracaoMs: dur,
        atrasoMs: ev.atrasoMs ?? Math.round(dur * 0.5),
        atacanteX: ev.atacanteX,
        atacanteY: ev.atacanteY ?? ev.y,
        alvoX: ev.alvoX,
        alvoY: ev.alvoY ?? ev.y,
        alvoUid: ev.alvoUid,
        ehJogador: ev.tipo !== 'dano_recebido',
        danoAplicado: false,
        texto: ev.texto,
        cor,
        grande: ev.tipo === 'critico',
        isCrit: ev.tipo === 'critico' && !reduzido,
      });
      return;
    }

    this.poolDano.spawn(
      ev.x,
      ev.y,
      ev.texto,
      cor,
      agoraMs,
      ev.tipo === 'critico'
    );
  }

  obterCamera(): { camX: number; camY: number } {
    return { camX: this.camX, camY: this.camY };
  }

  desenhar(
    canvas: HTMLCanvasElement,
    personagem: Personagem,
    estado: EstadoCaca,
    alphaTick: number,
    agoraMs: number
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.consumirEventos(estado, agoraMs);

    // Hit stop de 60 ms em crítico
    const emHitStop = agoraMs < this.hitStopAteMs;
    const tInterp = emHitStop ? 1 : Math.max(0, Math.min(1, alphaTick));

    // Interpolação suave entre tick anterior e atual
    const jogXBase =
      estado.jogadorAnteriorX +
      (estado.jogadorX - estado.jogadorAnteriorX) * tInterp;
    const jogYBase =
      estado.jogadorAnteriorY +
      (estado.jogadorY - estado.jogadorAnteriorY) * tInterp;

    // Câmera segue personagem com suavização independente de FPS
    const alvoCamX = Math.max(
      0,
      Math.min(MAPA_LARGURA - VIEW_LARGURA, jogXBase - VIEW_LARGURA / 2)
    );
    const alvoCamY = Math.max(
      0,
      Math.min(MAPA_ALTURA - VIEW_ALTURA, jogYBase - VIEW_ALTURA / 2)
    );
    const deltaMs =
      this.ultimoDesenhoMs > 0
        ? Math.max(0, Math.min(agoraMs - this.ultimoDesenhoMs, 100))
        : 16.67;
    this.ultimoDesenhoMs = agoraMs;
    if (!this.cameraInicializada) {
      this.camX = alvoCamX;
      this.camY = alvoCamY;
      this.cameraInicializada = true;
    } else {
      const fator = 1 - Math.pow(0.85, deltaMs / 16.67);
      this.camX += (alvoCamX - this.camX) * fator;
      this.camY += (alvoCamY - this.camY) * fator;
    }

    // Tremor leve em crítico
    let shakeX = 0;
    let shakeY = 0;
    if (agoraMs < this.tremorAteMs && !this.prefereMovimentoReduzido()) {
      shakeX = Math.round(Math.sin(agoraMs * 0.12) * 2.5);
      shakeY = Math.round(Math.cos(agoraMs * 0.17) * 2);
    }

    const camRenderX = Math.round(this.camX + shakeX);
    const camRenderY = Math.round(this.camY + shakeY);

    ctx.clearRect(0, 0, VIEW_LARGURA, VIEW_ALTURA);
    ctx.imageSmoothingEnabled = false;

    const mapaAtual = buscarMapaPorId(estado.mapaAtualId);
    const tema =
      TEMAS_MAPAS[estado.mapaAtualId] ?? TEMAS_MAPAS['campos-de-aurora'];

    // Fundo com tiles offscreen
    const fundoOff = obterFundoMapaOffscreen(
      mapaAtual,
      MAPA_LARGURA,
      MAPA_ALTURA
    );
    if (fundoOff) {
      ctx.drawImage(
        fundoOff,
        camRenderX,
        camRenderY,
        VIEW_LARGURA,
        VIEW_ALTURA,
        0,
        0,
        VIEW_LARGURA,
        VIEW_ALTURA
      );
    } else {
      ctx.fillStyle = tema.fundoPrincipal;
      ctx.fillRect(0, 0, VIEW_LARGURA, VIEW_ALTURA);
    }

    // Atualiza animações de golpes e aplica dano no meio (50%)
    let avancoJogX = 0;
    let avancoJogY = 0;
    for (let i = this.golpes.length - 1; i >= 0; i -= 1) {
      const g = this.golpes[i];
      const dec = agoraMs - g.inicioMs;
      if (dec >= g.duracaoMs) {
        this.golpes.splice(i, 1);
        continue;
      }

      if (!g.danoAplicado && dec >= g.atrasoMs) {
        g.danoAplicado = true;
        this.poolDano.spawn(
          g.alvoX,
          g.alvoY,
          g.texto,
          g.cor,
          agoraMs,
          g.grande
        );
        if (g.alvoUid) {
          this.flashMonstrosAteMs.set(g.alvoUid, agoraMs + 100);
          const dx = g.alvoX - g.atacanteX;
          const dy = g.alvoY - g.atacanteY;
          const dist = Math.max(1, Math.hypot(dx, dy));
          this.recuoMonstros.set(g.alvoUid, {
            dx: (dx / dist) * 2,
            dy: (dy / dist) * 2,
            ateMs: agoraMs + 120,
          });
        }
        if (g.isCrit) {
          this.hitStopAteMs = agoraMs + 60;
          this.tremorAteMs = agoraMs + 160;
        }
      }

      if (g.ehJogador) {
        const prog = dec / g.duracaoMs;
        const fator = prog < 0.5 ? prog * 2 : (1 - prog) * 2;
        const dx = g.alvoX - g.atacanteX;
        const dy = g.alvoY - g.atacanteY;
        const dist = Math.max(1, Math.hypot(dx, dy));
        avancoJogX += (dx / dist) * 3 * fator;
        avancoJogY += (dy / dist) * 3 * fator;
      }
    }

    const entidades: EntidadeOrdenavel[] = [];

    // 1) Loots no chão (arco + quique + brilho de raridade)
    for (const loot of estado.lootsNoChao) {
      const ageTicks = Math.max(0, estado.tickAtual - (loot.criadoTick ?? 0));
      const ageMs = ageTicks * 50;
      let lx = loot.x;
      let ly = loot.y;
      if (ageMs < 360) {
        const t = ageMs / 360;
        lx = loot.origemX + (loot.x - loot.origemX) * t;
        const baseY = loot.origemY + (loot.y - loot.origemY) * t;
        const salto =
          t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 16 : Math.sin(((t - 0.7) / 0.3) * Math.PI) * 5;
        ly = baseY - salto;
      }

      const corRar = COR_RARIDADE_ICONE[loot.raridade ?? 'comum'];
      const sx = lx - camRenderX;
      const sy = ly - camRenderY;

      entidades.push({
        y: ly,
        desenhar: () => {
          const pulso = 0.65 + 0.35 * Math.sin(agoraMs * 0.008);
          ctx.save();
          ctx.globalAlpha = pulso;
          ctx.fillStyle = corRar;
          ctx.beginPath();
          ctx.arc(sx, sy, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillRect(Math.round(sx) - 4, Math.round(sy) - 4, 8, 8);
          ctx.strokeStyle = '#1a1426';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(Math.round(sx) - 4, Math.round(sy) - 4, 8, 8);
          ctx.fillStyle = '#fbf6ea';
          ctx.font = '10px "Nunito Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(loot.nome, sx, sy - 9);
          ctx.restore();
        },
      });
    }

    // Loots voando até o personagem ao coletar
    for (let i = this.lootsVoando.length - 1; i >= 0; i -= 1) {
      const lv = this.lootsVoando[i];
      const dec = agoraMs - lv.inicioMs;
      if (dec >= 260) {
        this.lootsVoando.splice(i, 1);
        continue;
      }
      const t = dec / 260;
      const lx = lv.x + (jogXBase - lv.x) * t - camRenderX;
      const ly = lv.y + (jogYBase - lv.y) * t - camRenderY - Math.sin(t * Math.PI) * 12;
      entidades.push({
        y: jogYBase + 1,
        desenhar: () => {
          ctx.fillStyle = lv.cor;
          ctx.fillRect(Math.round(lx) - 3, Math.round(ly) - 3, 6, 6);
        },
      });
    }

    // 2) Monstros morrendo (pisca 3 vezes e some)
    for (let i = this.mortes.length - 1; i >= 0; i -= 1) {
      const dm = this.mortes[i];
      const dec = agoraMs - dm.inicioMs;
      if (dec >= 450) {
        this.mortes.splice(i, 1);
        continue;
      }
      const piscarVisivel = Math.floor(dec / 75) % 2 === 0;
      if (!piscarVisivel) continue;
      entidades.push({
        y: dm.y,
        desenhar: () => {
          desenharSprite(ctx, dm.spriteId, dm.x - camRenderX, dm.y - camRenderY, {
            alpha: 1 - dec / 450,
            flashBranco: true,
            agoraMs,
          });
        },
      });
    }

    // 3) Monstros vivos (ordenados por y)
    for (const m of estado.monstrosNoMapa) {
      if (!m.vivo) continue;
      const mxBase = m.anteriorX + (m.x - m.anteriorX) * tInterp;
      const myBase = m.anteriorY + (m.y - m.anteriorY) * tInterp;

      const recuo = this.recuoMonstros.get(m.uid);
      const recX = recuo && agoraMs < recuo.ateMs ? recuo.dx : 0;
      const recY = recuo && agoraMs < recuo.ateMs ? recuo.dy : 0;

      const bobM = m.andando ? (Math.floor(agoraMs / 150) % 2 === 0 ? -1 : 0) : 0;
      const sx = mxBase + recX - camRenderX;
      const sy = myBase + recY + bobM - camRenderY;
      const flashBranco = (this.flashMonstrosAteMs.get(m.uid) ?? 0) > agoraMs;
      const fadeIn = Math.min(
        1,
        (agoraMs - (this.spawnFadeInicioMs.get(m.uid) ?? 0)) / 350
      );

      entidades.push({
        y: myBase,
        desenhar: () => {
          const tempoQuadro = m.andando ? agoraMs * (400 / 150) : agoraMs;
          if (m.uid === estado.alvoMonstroUid) {
            ctx.strokeStyle = '#5fd3f5';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, 26, 0, Math.PI * 2);
            ctx.stroke();
          }
          const spriteId = m.definicao.sprite ?? m.definicao.id;
          const desenhou = desenharSprite(ctx, spriteId, sx, sy, {
            flipX: mxBase < jogXBase,
            flashBranco,
            alpha: fadeIn,
            agoraMs: tempoQuadro,
          });
          if (!desenhou) {
            ctx.fillStyle = flashBranco
              ? '#fbf6ea'
              : obterCorMonstro(m.definicao.id, m.isElite);
            ctx.beginPath();
            ctx.arc(sx, sy, 11, 0, Math.PI * 2);
            ctx.fill();
          }

          const w = 36;
          const pct = Math.max(0, m.hpAtual / m.hpMaximo);
          ctx.fillStyle = '#11162a';
          ctx.fillRect(sx - w / 2 - 1, sy - 34, w + 2, 6);
          ctx.fillStyle = m.isElite ? '#ffd75e' : '#e8505b';
          ctx.fillRect(sx - w / 2, sy - 33, w * pct, 4);

          ctx.fillStyle = '#e8ecf8';
          ctx.font = 'bold 11px "Nunito Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(m.definicao.nome, sx, sy + 36);
        },
      });
    }

    // 4) Personagem (bob 1px ao andar, quadro a cada 150ms, abaixado se sentado)
    const bobJog = estado.jogadorAndando
      ? Math.floor(agoraMs / 150) % 2 === 0
        ? -1
        : 0
      : 0;
    const offsetSentado = estado.sentado ? 4 : 0;
    const jx = jogXBase + avancoJogX - camRenderX;
    const jy = jogYBase + avancoJogY + bobJog + offsetSentado - camRenderY;

    entidades.push({
      y: jogYBase,
      desenhar: () => {
        // Coluna de luz dourada ao subir de nível
        if (agoraMs < this.levelUpAteMs) {
          const p = 1 - (this.levelUpAteMs - agoraMs) / 1400;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p) * 0.55;
          ctx.fillStyle = '#ffd75e';
          ctx.fillRect(Math.round(jx) - 18, 0, 36, jy + 20);
          ctx.restore();
        }

        const spriteClasse = resolverSpriteClasse(personagem.classe);
        const tempoAnim = estado.jogadorAndando
          ? agoraMs * (400 / 150)
          : agoraMs;

        ctx.save();
        if (estado.sentado) {
          ctx.translate(jx, jy);
          ctx.scale(1, 0.85);
          ctx.translate(-jx, -jy);
        }
        const desenhou = desenharSprite(ctx, spriteClasse, jx, jy, {
          flipX: estado.ultimoAlvoX < jogXBase,
          alpha: estado.emCidade ? 0.7 : 1,
          agoraMs: tempoAnim,
        });
        ctx.restore();

        if (!desenhou) {
          const vc = obterVisualClasse(personagem.classe);
          ctx.fillStyle = vc.cor;
          ctx.beginPath();
          ctx.arc(jx, jy, 11, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#fbf6ea';
        ctx.font = 'bold 12px "Pixelify Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          estado.sentado ? `${personagem.nome} (Sentado)` : personagem.nome,
          jx,
          jy - 34
        );

        // Nome da habilidade acima da cabeça + barra de conjuração
        if (agoraMs < this.skillAteMs && this.skillTexto) {
          const rest = (this.skillAteMs - agoraMs) / 850;
          ctx.fillStyle = '#ffd75e';
          ctx.font = 'bold 12px "Pixelify Sans", system-ui, sans-serif';
          ctx.fillText(this.skillTexto, jx, jy - 48);
          ctx.fillStyle = '#11162a';
          ctx.fillRect(jx - 22, jy - 44, 44, 4);
          ctx.fillStyle = '#5fd3f5';
          ctx.fillRect(jx - 22, jy - 44, 44 * (1 - rest), 4);
        }
      },
    });

    // Ordenação por Y em um único canvas
    entidades.sort((a, b) => a.y - b.y);
    for (const ent of entidades) {
      ent.desenhar();
    }

    // Números de dano com object pool
    this.poolDano.atualizarEDesenhar(ctx, agoraMs, camRenderX, camRenderY);
  }
}
