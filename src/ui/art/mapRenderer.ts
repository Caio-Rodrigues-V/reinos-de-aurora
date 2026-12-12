import {
  MAPA_ALTURA,
  MAPA_LARGURA,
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
import { GerenciadorEntidadesVisuais } from './entidades';
import { COR_RARIDADE_ICONE } from './icons';
import { desenharEntidade } from './rig';
import {
  calcularDirecao8,
  desenharSpritesheet8Dir,
} from './spritesheet8Dir';

export const MUNDO_VIEW_W = 480;
export const MUNDO_VIEW_H = 270;
const ALTURA_SPRITE_MUNDO = 36;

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

interface LootVoando {
  x: number;
  y: number;
  cor: string;
  inicioMs: number;
}

interface ParticulaPoeira {
  x: number;
  y: number;
  vx: number;
  vy: number;
  inicioMs: number;
}

interface ParticulaClima {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fase: number;
  tam: number;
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
  private readonly entidades = new GerenciadorEntidadesVisuais();
  private readonly golpes: GolpeAnimacao[] = [];
  private readonly recuoMonstros = new Map<
    number,
    { dx: number; dy: number; ateMs: number }
  >();
  private readonly lootsVoando: LootVoando[] = [];
  private readonly poeiras: ParticulaPoeira[] = [];
  private readonly particulasClima: ParticulaClima[] = Array.from(
    { length: 24 },
    (_, i) => ({
      x: (i * 43) % MUNDO_VIEW_W,
      y: (i * 29) % MUNDO_VIEW_H,
      vx: ((i % 5) - 2) * 0.08,
      vy: -0.06 - (i % 4) * 0.04,
      fase: i * 0.7,
      tam: 1.4 + (i % 3) * 0.6,
    })
  );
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
    this.lootsVoando.length = 0;
    this.poeiras.length = 0;
    this.monstrosVivosAntes.clear();
    this.spawnFadeInicioMs.clear();
    this.entidades.limpar();
  }

  consumirEventos(estado: EstadoCaca, agoraMs: number): void {
    const reduzido = this.prefereMovimentoReduzido();

    for (const m of estado.monstrosNoMapa) {
      if (m.vivo && !this.monstrosVivosAntes.has(m.uid)) {
        this.monstrosVivosAntes.add(m.uid);
        this.spawnFadeInicioMs.set(m.uid, agoraMs);
      } else if (!m.vivo && this.monstrosVivosAntes.has(m.uid)) {
        this.monstrosVivosAntes.delete(m.uid);
      }
    }

    for (const ev of estado.eventosVisuais ?? []) {
      if (ev.id <= this.ultimoEventoId) continue;
      this.ultimoEventoId = ev.id;
      this.tratarEvento(ev, estado, agoraMs, reduzido);
    }
  }

  private tratarEvento(
    ev: EventoVisualCombate,
    estado: EstadoCaca,
    agoraMs: number,
    reduzido: boolean
  ): void {
    if (ev.tipo === 'morte_monstro') {
      this.entidades.iniciarMorte(
        ev.alvoUid ?? ev.id,
        ev.spriteId ?? 'gelinho',
        ev.x,
        ev.y,
        agoraMs
      );
      return;
    }

    if (ev.tipo === 'coleta') {
      this.lootsVoando.push({
        x: ev.x,
        y: ev.y,
        cor: ev.cor ?? '#ffd75e',
        inicioMs: agoraMs,
      });
      return;
    }

    if (ev.tipo === 'nivel') {
      this.levelUpAteMs = agoraMs + 1400;
      this.poolDano.spawn(ev.x, ev.y - 24, ev.texto, '#ffd75e', agoraMs, true);
      return;
    }

    if (ev.tipo === 'cura') {
      this.poolDano.spawn(ev.x, ev.y - 16, ev.texto, '#8fdc5a', agoraMs, false);
      return;
    }

    if (ev.tipo === 'skill') {
      this.skillTexto = ev.habilidadeNome ?? ev.texto;
      this.skillAteMs = agoraMs + 850;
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
      const ehJogador = ev.tipo !== 'dano_recebido';

      if (ehJogador) {
        this.entidades.iniciarAtaque(
          'jogador',
          dur,
          ev.alvoX,
          agoraMs,
          ev.tipo === 'skill'
        );
      } else {
        let melhorUid: number | null = null;
        let melhorDist = Infinity;
        for (const m of estado.monstrosNoMapa) {
          if (!m.vivo) continue;
          const d = Math.hypot(
            m.x - ev.atacanteX,
            m.y - (ev.atacanteY ?? ev.y)
          );
          if (d < melhorDist) {
            melhorDist = d;
            melhorUid = m.uid;
          }
        }
        if (melhorUid !== null) {
          this.entidades.iniciarAtaque(
            `monstro:${melhorUid}`,
            dur,
            ev.alvoX,
            agoraMs
          );
        }
      }

      this.golpes.push({
        inicioMs: agoraMs,
        duracaoMs: dur,
        atrasoMs: ev.atrasoMs ?? Math.round(dur * 0.5),
        atacanteX: ev.atacanteX,
        atacanteY: ev.atacanteY ?? ev.y,
        alvoX: ev.alvoX,
        alvoY: ev.alvoY ?? ev.y,
        alvoUid: ev.alvoUid,
        ehJogador,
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

    const emHitStop = agoraMs < this.hitStopAteMs;
    const tInterp = emHitStop ? 1 : Math.max(0, Math.min(1, alphaTick));

    const jogXBase =
      estado.jogadorAnteriorX +
      (estado.jogadorX - estado.jogadorAnteriorX) * tInterp;
    const jogYBase =
      estado.jogadorAnteriorY +
      (estado.jogadorY - estado.jogadorAnteriorY) * tInterp;

    const alvoCamX = Math.max(
      0,
      Math.min(MAPA_LARGURA - MUNDO_VIEW_W, jogXBase - MUNDO_VIEW_W / 2)
    );
    const alvoCamY = Math.max(
      0,
      Math.min(MAPA_ALTURA - MUNDO_VIEW_H, jogYBase - MUNDO_VIEW_H / 2)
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

    let shakeX = 0;
    let shakeY = 0;
    if (agoraMs < this.tremorAteMs && !this.prefereMovimentoReduzido()) {
      shakeX = Math.sin(agoraMs * 0.12) * 2.2;
      shakeY = Math.cos(agoraMs * 0.17) * 1.8;
    }

    const camRenderX = this.camX + shakeX;
    const camRenderY = this.camY + shakeY;

    const zoom = Math.max(0.5, canvas.width / MUNDO_VIEW_W);
    const escalaDpr = Math.max(1, Math.ceil(zoom));

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(zoom, zoom);

    const mapaAtual = buscarMapaPorId(estado.mapaAtualId);
    const tema =
      TEMAS_MAPAS[estado.mapaAtualId] ?? TEMAS_MAPAS['campos-de-aurora'];

    const fundoOff = obterFundoMapaOffscreen(
      mapaAtual,
      MAPA_LARGURA,
      MAPA_ALTURA,
      escalaDpr
    );
    if (fundoOff) {
      ctx.drawImage(
        fundoOff,
        camRenderX * escalaDpr,
        camRenderY * escalaDpr,
        MUNDO_VIEW_W * escalaDpr,
        MUNDO_VIEW_H * escalaDpr,
        0,
        0,
        MUNDO_VIEW_W,
        MUNDO_VIEW_H
      );
    } else {
      ctx.fillStyle = tema.fundoPrincipal;
      ctx.fillRect(0, 0, MUNDO_VIEW_W, MUNDO_VIEW_H);
    }

    // Atualiza animações de golpes e aplica dano/flash (120 ms) no meio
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
          g.alvoY - 24,
          g.texto,
          g.cor,
          agoraMs,
          g.grande
        );
        if (g.ehJogador && g.alvoUid) {
          this.entidades.aplicarDano(`monstro:${g.alvoUid}`, agoraMs);
          const dx = g.alvoX - g.atacanteX;
          const dy = g.alvoY - g.atacanteY;
          const dist = Math.max(1, Math.hypot(dx, dy));
          this.recuoMonstros.set(g.alvoUid, {
            dx: (dx / dist) * 2,
            dy: (dy / dist) * 2,
            ateMs: agoraMs + 120,
          });
        } else if (!g.ehJogador) {
          this.entidades.aplicarDano('jogador', agoraMs);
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

    const entidadesDesenho: EntidadeOrdenavel[] = [];

    // 1) Loots no chão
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
          t < 0.7
            ? Math.sin((t / 0.7) * Math.PI) * 16
            : Math.sin(((t - 0.7) / 0.3) * Math.PI) * 5;
        ly = baseY - salto;
      }

      const corRar = COR_RARIDADE_ICONE[loot.raridade ?? 'comum'];
      const sx = lx - camRenderX;
      const sy = ly - camRenderY;

      entidadesDesenho.push({
        y: ly,
        desenhar: () => {
          const pulso = 0.65 + 0.35 * Math.sin(agoraMs * 0.008);
          ctx.save();
          ctx.globalAlpha = pulso;
          ctx.fillStyle = corRar;
          ctx.beginPath();
          ctx.arc(sx, sy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1a1426';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#fbf6ea';
          ctx.font = '700 9px "Nunito", "Nunito Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#1a1426';
          ctx.lineWidth = 2.5;
          ctx.strokeText(loot.nome, sx, sy - 8);
          ctx.fillText(loot.nome, sx, sy - 8);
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
      const ly =
        lv.y + (jogYBase - lv.y) * t - camRenderY - Math.sin(t * Math.PI) * 12;
      entidadesDesenho.push({
        y: jogYBase + 1,
        desenhar: () => {
          ctx.fillStyle = lv.cor;
          ctx.beginPath();
          ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
          ctx.fill();
        },
      });
    }

    // 2) Monstros morrendo (por 0,3 s; depois remove)
    for (const dm of this.entidades.obterMorrendoAtivos(agoraMs)) {
      const sx = dm.x - camRenderX;
      const sy = dm.y + 4 - camRenderY;
      entidadesDesenho.push({
        y: dm.y,
        desenhar: () => {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          const desenhouRig = desenharEntidade(ctx, {
            id: dm.spriteId,
            x: sx * zoom,
            y: sy * zoom,
            altura: ALTURA_SPRITE_MUNDO * zoom,
            anim: 'morrendo',
            t: this.entidades.obterTempoAnimSeg(dm, agoraMs),
            viradoEsquerda: dm.viradoEsquerda,
            flashBranco: 0.7,
          });
          ctx.restore();

          if (!desenhouRig) {
            const prog = Math.min(1, this.entidades.obterTempoAnimSeg(dm, agoraMs) / 0.3);
            desenharSprite(ctx, dm.spriteId, sx, sy, {
              alturaMundo: ALTURA_SPRITE_MUNDO,
              escalaPixelDpr: escalaDpr,
              escalaX: Math.max(0.05, 1 - prog),
              escalaY: Math.max(0.05, 1 - prog),
              alpha: Math.max(0, 1 - prog),
              flashBranco: true,
              sombra: false,
            });
          }
        },
      });
    }

    // 3) Monstros vivos (ordenados por Y, pés na célula)
    for (const m of estado.monstrosNoMapa) {
      if (!m.vivo) continue;
      const mxBase = m.anteriorX + (m.x - m.anteriorX) * tInterp;
      const myBase = m.anteriorY + (m.y - m.anteriorY) * tInterp;

      const spriteId = m.definicao.sprite ?? m.definicao.id;
      const velMonstroPx =
        16 / (Math.max(60, m.definicao.velocidadeMsPorCelula ?? 220) / 1000);
      const { ent, emitiuPasso } = this.entidades.atualizarEntidade(
        `monstro:${m.uid}`,
        spriteId,
        mxBase,
        myBase,
        jogXBase,
        agoraMs,
        velMonstroPx
      );
      if (emitiuPasso) {
        this.poeiras.push({
          x: mxBase,
          y: myBase + 4,
          vx: (Math.random() - 0.5) * 14,
          vy: -8 - Math.random() * 6,
          inicioMs: agoraMs,
        });
      }

      const recuo = this.recuoMonstros.get(m.uid);
      const recX = recuo && agoraMs < recuo.ateMs ? recuo.dx : 0;
      const recY = recuo && agoraMs < recuo.ateMs ? recuo.dy : 0;

      const sx = mxBase + recX - camRenderX;
      const sy = myBase + 4 + recY - camRenderY;
      const flash = this.entidades.obterFlashBranco(ent, agoraMs);
      const fadeIn = Math.min(
        1,
        (agoraMs - (this.spawnFadeInicioMs.get(m.uid) ?? 0)) / 350
      );

      entidadesDesenho.push({
        y: myBase,
        desenhar: () => {
          if (m.uid === estado.alvoMonstroUid) {
            ctx.strokeStyle = '#5fd3f5';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(sx, sy - 1, 16, 6, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          const desenhouRig = desenharEntidade(ctx, {
            id: spriteId,
            x: sx * zoom,
            y: sy * zoom,
            altura: ALTURA_SPRITE_MUNDO * zoom,
            anim: ent.anim,
            t: this.entidades.obterTempoAnimSeg(ent, agoraMs),
            animAnterior: ent.animAnterior,
            tAnterior: this.entidades.obterTempoAnteriorSeg(ent, agoraMs),
            mistura: this.entidades.obterMistura(ent, agoraMs),
            viradoEsquerda: ent.viradoEsquerda,
            duracaoAtaque: ent.duracaoAtaqueSeg,
            velocidadePxPorSeg: velMonstroPx,
            alpha: fadeIn,
            flashBranco: flash,
            mola: this.entidades.obterMola(ent),
          });
          ctx.restore();

          if (!desenhouRig) {
            const desenhouSvg = desenharSprite(ctx, spriteId, sx, sy, {
              alturaMundo: ALTURA_SPRITE_MUNDO,
              escalaPixelDpr: escalaDpr,
              flipX: ent.viradoEsquerda,
              flashBranco: flash > 0,
              alpha: fadeIn,
              sombra: false,
            });
            if (!desenhouSvg) {
              ctx.fillStyle =
                flash > 0
                  ? '#fbf6ea'
                  : obterCorMonstro(m.definicao.id, m.isElite);
              ctx.beginPath();
              ctx.arc(sx, sy - 12, 11, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          const w = 30;
          const pct = Math.max(0, m.hpAtual / m.hpMaximo);
          ctx.fillStyle = '#11162a';
          ctx.fillRect(sx - w / 2 - 1, sy - 42, w + 2, 5);
          ctx.fillStyle = m.isElite ? '#ffd75e' : '#e8505b';
          ctx.fillRect(sx - w / 2, sy - 41, w * pct, 3);

          ctx.font = '800 9px "Nunito", "Nunito Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#1a1426';
          ctx.lineWidth = 2.5;
          ctx.lineJoin = 'round';
          ctx.strokeText(m.definicao.nome, sx, sy + 11);
          ctx.fillStyle = '#e8ecf8';
          ctx.fillText(m.definicao.nome, sx, sy + 11);
        },
      });
    }

    // 4) Personagem
    const spriteClasse = resolverSpriteClasse(personagem.classe);
    const velJogPx =
      16 /
      (Math.max(50, estado.velocidadeJogadorMsPorCelula ?? 150) / 1000);
    const { ent: entJog, emitiuPasso: passoJog } =
      this.entidades.atualizarEntidade(
        'jogador',
        spriteClasse,
        jogXBase,
        jogYBase,
        estado.ultimoAlvoX,
        agoraMs,
        velJogPx
      );
    if (passoJog) {
      this.poeiras.push({
        x: jogXBase,
        y: jogYBase + 4,
        vx: (Math.random() - 0.5) * 16,
        vy: -10 - Math.random() * 6,
        inicioMs: agoraMs,
      });
    }
    const offsetSentado = estado.sentado ? 3 : 0;
    const jx = jogXBase + avancoJogX - camRenderX;
    const jy = jogYBase + 4 + avancoJogY + offsetSentado - camRenderY;
    const flashJog = this.entidades.obterFlashBranco(entJog, agoraMs);

    entidadesDesenho.push({
      y: jogYBase,
      desenhar: () => {
        if (agoraMs < this.levelUpAteMs) {
          const p = 1 - (this.levelUpAteMs - agoraMs) / 1400;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p) * 0.55;
          ctx.fillStyle = '#ffd75e';
          ctx.fillRect(jx - 16, 0, 32, jy + 10);
          ctx.restore();
        }

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const dirDx = estado.jogadorAndando
          ? estado.jogadorX - estado.jogadorAnteriorX
          : estado.ultimoAlvoX - jogXBase;
        const dirDy = estado.jogadorAndando
          ? estado.jogadorY - estado.jogadorAnteriorY
          : estado.ultimoAlvoY - jogYBase;
        const dir8 = calcularDirecao8(dirDx, dirDy);

        const desenhouSheet = desenharSpritesheet8Dir(ctx, {
          id: spriteClasse,
          x: jx * zoom,
          y: jy * zoom,
          alturaMundo: ALTURA_SPRITE_MUNDO * zoom,
          anim: entJog.anim,
          tempoAnimSeg: this.entidades.obterTempoAnimSeg(entJog, agoraMs),
          direcao: dir8,
          alpha: estado.emCidade ? 0.7 : 1,
          flashBranco: flashJog,
        });

        const desenhouRig =
          desenhouSheet ||
          desenharEntidade(ctx, {
            id: spriteClasse,
            x: jx * zoom,
            y: jy * zoom,
            altura: ALTURA_SPRITE_MUNDO * zoom,
            anim: entJog.anim,
            t: this.entidades.obterTempoAnimSeg(entJog, agoraMs),
            animAnterior: entJog.animAnterior,
            tAnterior: this.entidades.obterTempoAnteriorSeg(entJog, agoraMs),
            mistura: this.entidades.obterMistura(entJog, agoraMs),
            viradoEsquerda: entJog.viradoEsquerda,
            duracaoAtaque: entJog.duracaoAtaqueSeg,
            velocidadePxPorSeg: velJogPx,
            alpha: estado.emCidade ? 0.7 : 1,
            flashBranco: flashJog,
            mola: this.entidades.obterMola(entJog),
          });
        ctx.restore();

        if (!desenhouRig) {
          const desenhouSvg = desenharSprite(ctx, spriteClasse, jx, jy, {
            alturaMundo: ALTURA_SPRITE_MUNDO,
            escalaPixelDpr: escalaDpr,
            flipX: entJog.viradoEsquerda,
            alpha: estado.emCidade ? 0.7 : 1,
            flashBranco: flashJog > 0,
            sombra: false,
          });
          if (!desenhouSvg) {
            const vc = obterVisualClasse(personagem.classe);
            ctx.fillStyle = vc.cor;
            ctx.beginPath();
            ctx.arc(jx, jy - 12, 11, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.font = '800 10px "Nunito", "Nunito Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#1a1426';
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        const nomeExibido = estado.sentado
          ? `${personagem.nome} (Sentado)`
          : personagem.nome;
        ctx.strokeText(nomeExibido, jx, jy - 40);
        ctx.fillStyle = '#fbf6ea';
        ctx.fillText(nomeExibido, jx, jy - 40);

        if (agoraMs < this.skillAteMs && this.skillTexto) {
          const rest = (this.skillAteMs - agoraMs) / 850;
          ctx.font = '800 10px "Nunito", "Nunito Sans", system-ui, sans-serif';
          ctx.strokeText(this.skillTexto, jx, jy - 53);
          ctx.fillStyle = '#ffd75e';
          ctx.fillText(this.skillTexto, jx, jy - 53);
          ctx.fillStyle = '#11162a';
          ctx.fillRect(jx - 20, jy - 49, 40, 4);
          ctx.fillStyle = '#5fd3f5';
          ctx.fillRect(jx - 20, jy - 49, 40 * (1 - rest), 4);
        }
      },
    });

    // Poeira a cada passo no chão
    for (let i = this.poeiras.length - 1; i >= 0; i -= 1) {
      const p = this.poeiras[i];
      const dec = agoraMs - p.inicioMs;
      if (dec >= 340) {
        this.poeiras.splice(i, 1);
        continue;
      }
      const t = dec / 340;
      const px = p.x + p.vx * t - camRenderX;
      const py = p.y + p.vy * t - camRenderY;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.45;
      ctx.fillStyle = '#c8c3d4';
      ctx.beginPath();
      ctx.arc(px, py, 2 + t * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    entidadesDesenho.sort((a, b) => a.y - b.y);
    for (const ent of entidadesDesenho) {
      ent.desenhar();
    }

    // Clima do mapa: multiply + 2 camadas de névoa em parallax + luz radial + partículas + vinheta
    this.desenharClimaMapa(
      ctx,
      estado.mapaAtualId,
      camRenderX,
      camRenderY,
      jx,
      jy - 14,
      agoraMs
    );

    this.poolDano.atualizarEDesenhar(ctx, camRenderX, camRenderY, agoraMs);
    ctx.restore();
  }

  private desenharClimaMapa(
    ctx: CanvasRenderingContext2D,
    mapaId: string,
    camX: number,
    camY: number,
    luzX: number,
    luzY: number,
    agoraMs: number
  ): void {
    // 1) Multiply para escurecer a atmosfera
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle =
      mapaId === 'ruinas-de-solis'
        ? 'rgba(32, 22, 28, 0.28)'
        : mapaId === 'bosque-nebuloso'
          ? 'rgba(20, 22, 36, 0.3)'
          : 'rgba(24, 28, 26, 0.22)';
    ctx.fillRect(0, 0, MUNDO_VIEW_W, MUNDO_VIEW_H);
    ctx.restore();

    // 2) Duas camadas de névoa em parallax
    ctx.save();
    for (let camada = 0; camada < 2; camada += 1) {
      const fatorParallax = camada === 0 ? 0.3 : 0.6;
      const deslX = (camX * fatorParallax + agoraMs * (0.008 + camada * 0.005)) % MUNDO_VIEW_W;
      const deslY = (camY * fatorParallax * 0.5) % MUNDO_VIEW_H;
      ctx.fillStyle =
        camada === 0 ? 'rgba(107, 111, 138, 0.09)' : 'rgba(107, 111, 138, 0.12)';
      for (let i = -1; i <= 2; i += 1) {
        const nx = i * 240 - deslX;
        const ny = (camada === 0 ? 70 : 175) - deslY * 0.2;
        ctx.beginPath();
        ctx.ellipse(nx + 120, ny, 160, 44, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3) Luz radial suave em volta do personagem + partículas ambientais em modo lighter
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gradLuz = ctx.createRadialGradient(luzX, luzY, 6, luzX, luzY, 96);
    gradLuz.addColorStop(0, 'rgba(255, 198, 120, 0.22)');
    gradLuz.addColorStop(0.5, 'rgba(123, 92, 255, 0.08)');
    gradLuz.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradLuz;
    ctx.beginPath();
    ctx.arc(luzX, luzY, 96, 0, Math.PI * 2);
    ctx.fill();

    const corParticula =
      mapaId === 'ruinas-de-solis'
        ? '#ff7a2e'
        : mapaId === 'bosque-nebuloso'
          ? '#7b5cff'
          : '#a6e28a';
    ctx.fillStyle = corParticula;
    for (const p of this.particulasClima) {
      p.x = (p.x + p.vx + MUNDO_VIEW_W) % MUNDO_VIEW_W;
      p.y = (p.y + p.vy + MUNDO_VIEW_H) % MUNDO_VIEW_H;
      const pulso = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(agoraMs * 0.004 + p.fase));
      ctx.globalAlpha = pulso;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.tam, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4) Vinheta nas bordas
    ctx.save();
    const vinheta = ctx.createRadialGradient(
      MUNDO_VIEW_W / 2,
      MUNDO_VIEW_H / 2,
      MUNDO_VIEW_H * 0.35,
      MUNDO_VIEW_W / 2,
      MUNDO_VIEW_H / 2,
      MUNDO_VIEW_W * 0.65
    );
    vinheta.addColorStop(0, 'rgba(13, 11, 18, 0)');
    vinheta.addColorStop(1, 'rgba(13, 11, 18, 0.62)');
    ctx.fillStyle = vinheta;
    ctx.fillRect(0, 0, MUNDO_VIEW_W, MUNDO_VIEW_H);
    ctx.restore();
  }
}
