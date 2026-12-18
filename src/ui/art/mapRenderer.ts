import {
  MAPA_ALTURA,
  MAPA_LARGURA,
  type EstadoCaca,
  type EventoVisualCombate,
} from '../../game/combat';
import {
  ARTE_MAPAS,
  montarFiltroPaleta,
  type TipoFxNinja,
} from '../../game/data/arte';
import { NPCS_CIDADE, PREDIOS_CIDADE } from '../../game/data/cidade';
import { celulaBloqueadaNoMapa } from '../../game/data/colisoes';
import { buscarMapaPorId } from '../../game/data/maps';
import { iconeItem } from '../../game/data/itemIcones';
import { obterVisualEquipamentoPersonagem } from '../../game/data/items';
import { iconeSkill } from '../../game/data/skillIcones';
import { CATALOGO_MONTARIAS, buscarMascotePorId } from '../../game/pets';
import type { Personagem } from '../../game/types';
import type { JogadorNoMapaRemoto } from '../supabase';
import { obterCorMonstro, obterVisualClasse } from '../sprites';
import { PoolNumerosDano } from './damagePool';
import { COR_RARIDADE_ICONE } from './icons';
import { desenharBrilhoRefino } from './refineGlow';
import { carregarCenarioMapa } from './cenarios';
import { desenharMonstro, ehMonstroVoador } from './monstros';

export const ESCALA_ATOR = {
  heroi: 48,
  npc: 48,
  jogador: 48,
  monstroComum: 44,
  monstroVoador: 40,
  chefe: 96,
} as const;
import {
  calcularDirecao4,
  desenharAtorNinja,
  desenharFxNinja,
  obterFundoCidadeNinja,
  obterFundoMapaNinja,
  obterFundoTorreNinja,
  obterImagemUrl,
  obterPropsAltosMapaNinja,
  type AnimNinja,
  type Direcao4,
} from './ninjaArt';

export function calcularZoomMundo(canvasW: number, canvasH: number): number {
  return Math.max(canvasH / MAPA_ALTURA, canvasW / MAPA_LARGURA);
}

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
  isSkill: boolean;
  fxTipo?: TipoFxNinja;
  danoAplicado: boolean;
  texto: string;
  cor: string;
  grande: boolean;
  isCrit: boolean;
  vantagemElem?: 'fraco' | 'resiste';
}

interface MorteNinja {
  id: string;
  x: number;
  y: number;
  direcao: Direcao4;
  inicioMs: number;
}

interface FxAtivo {
  tipo: TipoFxNinja;
  x: number;
  y: number;
  inicioMs: number;
  duracaoMs: number;
  escala?: number;
}

interface LootVoando {
  x: number;
  y: number;
  cor: string;
  inicioMs: number;
}

interface CartaCaindo {
  x: number;
  y: number;
  inicioMs: number;
  duracaoMs: number;
}

interface EntidadeOrdenavel {
  y: number;
  desenhar: () => void;
}

export class RenderizadorMapa60fps {
  private camX = 0;
  private camY = 0;
  private zoomAtual = 1.5;
  private cameraInicializada = false;
  private ultimoDesenhoMs = 0;
  private ultimoEventoId = 0;
  private hitStopAteMs = 0;
  private tremorAteMs = 0;
  private skillTexto = '';
  private skillId: string | null = null;
  private skillAteMs = 0;
  private levelUpAteMs = 0;
  private petCoracaoAteMs = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('aurora:pet-fed', () => {
        this.petCoracaoAteMs = performance.now() + 2400;
      });
    }
  }

  private jogadorAtaqueAteMs = 0;
  private readonly monstroAtaqueAteMs = new Map<number, number>();
  private readonly flashMonstrosAteMs = new Map<number, number>();
  private flashJogadorAteMs = 0;
  private readonly recuoMonstros = new Map<
    number,
    { dx: number; dy: number; ateMs: number }
  >();
  private readonly mortes: MorteNinja[] = [];
  private readonly efeitos: FxAtivo[] = [];
  private readonly lootsVoando: LootVoando[] = [];
  private readonly cartasCaindo: CartaCaindo[] = [];
  private readonly monstrosVivosAntes = new Set<number>();
  private readonly spawnFadeInicioMs = new Map<number, number>();
  private readonly posRemotaInterp = new Map<string, { x: number; y: number }>();
  private ultimoPassoJog = -1;

  private readonly poolDano = new PoolNumerosDano();

  private prefereMovimentoReduzido(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  limparParaNovoMapa(): void {
    this.cameraInicializada = false;
    this.ultimoDesenhoMs = 0;
    this.golpes.length = 0;
    this.mortes.length = 0;
    this.efeitos.length = 0;
    this.lootsVoando.length = 0;
    this.cartasCaindo.length = 0;
    this.monstrosVivosAntes.clear();
    this.spawnFadeInicioMs.clear();
  }

  private readonly golpes: GolpeAnimacao[] = [];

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
      this.mortes.push({
        id: ev.spriteId ?? 'gelinho',
        x: ev.x,
        y: ev.y,
        direcao: 0,
        inicioMs: agoraMs,
      });
      this.efeitos.push({
        tipo: 'smoke',
        x: ev.x,
        y: ev.y,
        inicioMs: agoraMs,
        duracaoMs: 360,
      });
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

    if (ev.tipo === 'carta') {
      this.cartasCaindo.push({
        x: ev.x,
        y: ev.y,
        inicioMs: agoraMs,
        duracaoMs: 1400,
      });
      this.efeitos.push({
        tipo: 'magic',
        x: ev.x,
        y: ev.y,
        inicioMs: agoraMs,
        duracaoMs: 700,
        escala: 1.4,
      });
      this.poolDano.spawn(ev.x, ev.y - 20, 'CARTA!', '#ffd75e', agoraMs, true);
      return;
    }

    if (ev.tipo === 'chefe_spawn') {
      if (!reduzido) {
        this.tremorAteMs = agoraMs + 420;
      }
      this.poolDano.spawn(
        ev.x,
        ev.y - 24,
        `CHEFE: ${ev.texto}`,
        '#ff5e6c',
        agoraMs,
        true
      );
      return;
    }

    if (ev.tipo === 'evento_inicio') {
      this.poolDano.spawn(
        ev.x,
        ev.y - 24,
        ev.texto,
        '#ffd75e',
        agoraMs,
        true
      );
      return;
    }

    if (ev.tipo === 'nivel') {
      this.levelUpAteMs = agoraMs + 1400;
      this.poolDano.spawn(ev.x, ev.y - 46, ev.texto, '#ffd75e', agoraMs, true);
      this.efeitos.push({
        tipo: 'magic',
        x: ev.x,
        y: ev.y,
        inicioMs: agoraMs,
        duracaoMs: 600,
      });
      return;
    }

    if (ev.tipo === 'cura') {
      this.poolDano.spawn(ev.x, ev.y - 38, ev.texto, '#8fdc5a', agoraMs, false);
      return;
    }

    if (ev.tipo === 'skill') {
      this.skillTexto = ev.habilidadeNome ?? ev.texto;
      this.skillId = ev.skillId ?? null;
      this.skillAteMs = agoraMs + 800;
      const fx = ev.fxTipo ?? 'magic';
      this.efeitos.push({
        tipo: fx,
        x: ev.alvoX ?? ev.x,
        y: ev.alvoY ?? ev.y,
        inicioMs: agoraMs,
        duracaoMs: fx === 'explosion' ? 520 : 380,
        escala: fx === 'explosion' ? 1.35 : 1,
      });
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
        this.jogadorAtaqueAteMs = agoraMs + Math.min(dur, 280);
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
          this.monstroAtaqueAteMs.set(melhorUid, agoraMs + 280);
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
        isSkill: ev.tipo === 'skill',
        fxTipo: ev.fxTipo,
        danoAplicado: false,
        texto: ev.texto,
        cor,
        grande: ev.tipo === 'critico' || ev.vantagemElem === 'fraco',
        isCrit: ev.tipo === 'critico' && !reduzido,
        vantagemElem: ev.vantagemElem,
      });
      return;
    }

    this.poolDano.spawn(
      ev.x,
      ev.y - 38,
      ev.texto,
      cor,
      agoraMs,
      ev.tipo === 'critico'
    );
  }

  obterZoomAtual(): number {
    return this.zoomAtual;
  }

  obterCamera(): { camX: number; camY: number } {
    return { camX: this.camX, camY: this.camY };
  }

  desenhar(
    canvas: HTMLCanvasElement,
    personagem: Personagem,
    estado: EstadoCaca,
    alphaTick: number,
    agoraMs: number,
    opcoes?: {
      qualidade?: 'alta' | 'baixa';
      mostrarNomes?: boolean;
      mostrarHp?: boolean;
      mostrarDano?: boolean;
      mostrarOutrosJogadores?: boolean;
      esconderChapeu?: boolean;
      outrosJogadores?: JogadorNoMapaRemoto[];
      marcadoresNpc?: Record<string, '!' | '?' | null>;
      editorColisao?: boolean;
    }
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const qualidadeBaixa = opcoes?.qualidade === 'baixa';
    const mostrarNomes = opcoes?.mostrarNomes !== false;
    const mostrarHp = opcoes?.mostrarHp !== false;
    const mostrarDano = opcoes?.mostrarDano !== false;
    const mostrarOutros = opcoes?.mostrarOutrosJogadores !== false;
    const outrosJogadores = opcoes?.outrosJogadores ?? [];

    this.consumirEventos(estado, agoraMs);

    const emHitStop = agoraMs < this.hitStopAteMs;
    const tInterp = emHitStop ? 1 : Math.max(0, Math.min(1, alphaTick));

    const jogXBase =
      estado.jogadorAnteriorX +
      (estado.jogadorX - estado.jogadorAnteriorX) * tInterp;
    const jogYBase =
      estado.jogadorAnteriorY +
      (estado.jogadorY - estado.jogadorAnteriorY) * tInterp;

    const zoomMundo = calcularZoomMundo(canvas.width, canvas.height);
    this.zoomAtual = zoomMundo;
    const viewMundoW = canvas.width / zoomMundo;
    const viewMundoH = canvas.height / zoomMundo;

    const alvoCamX = Math.max(
      0,
      Math.min(Math.max(0, MAPA_LARGURA - viewMundoW), jogXBase - viewMundoW / 2)
    );
    const alvoCamY = Math.max(
      0,
      Math.min(Math.max(0, MAPA_ALTURA - viewMundoH), jogYBase - viewMundoH / 2)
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
      shakeX = Math.round(Math.sin(agoraMs * 0.12) * 1.5);
      shakeY = Math.round(Math.cos(agoraMs * 0.17) * 1.5);
    }

    const camRenderX = Math.round(this.camX + shakeX);
    const camRenderY = Math.round(this.camY + shakeY);

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.scale(this.zoomAtual, this.zoomAtual);

    const mapaAtual = buscarMapaPorId(estado.mapaAtualId);
    const cenarioId = estado.emCidade ? 'cidade-aurora' : mapaAtual.id;
    const cenarioWebp = !estado.emTorre ? carregarCenarioMapa(cenarioId) : null;
    const srcW = Math.min(MAPA_LARGURA - camRenderX, viewMundoW);
    const srcH = Math.min(MAPA_ALTURA - camRenderY, viewMundoH);

    if (cenarioWebp) {
      const escX = cenarioWebp.naturalWidth / MAPA_LARGURA;
      const escY = cenarioWebp.naturalHeight / MAPA_ALTURA;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(
        cenarioWebp,
        camRenderX * escX,
        camRenderY * escY,
        srcW * escX,
        srcH * escY,
        0,
        0,
        srcW,
        srcH
      );
      ctx.imageSmoothingEnabled = false;
    } else {
      const fundoOff = estado.emCidade
        ? obterFundoCidadeNinja(MAPA_LARGURA, MAPA_ALTURA)
        : estado.emTorre
          ? obterFundoTorreNinja(MAPA_LARGURA, MAPA_ALTURA)
          : obterFundoMapaNinja(mapaAtual, MAPA_LARGURA, MAPA_ALTURA);
      if (fundoOff) {
        ctx.drawImage(
          fundoOff,
          camRenderX,
          camRenderY,
          srcW,
          srcH,
          0,
          0,
          srcW,
          srcH
        );
      } else {
        ctx.fillStyle = '#0d0b12';
        ctx.fillRect(0, 0, viewMundoW, viewMundoH);
      }
    }

    const particulaTipo = ARTE_MAPAS[mapaAtual.id]?.particulas;
    if (particulaTipo && !qualidadeBaixa) {
      ctx.save();
      const t = agoraMs / 1000;
      for (let i = 0; i < 18; i += 1) {
        const px = ((i * 73 + Math.floor(t * (particulaTipo === 'brasas' ? 8 : 3))) % viewMundoW);
        const py =
          particulaTipo === 'brasas'
            ? viewMundoH - (((i * 41 + Math.floor(t * 14)) % viewMundoH))
            : ((i * 53 + Math.floor(Math.sin(t + i) * 4)) % viewMundoH);
        const alpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
        ctx.fillStyle =
          particulaTipo === 'brasas'
            ? `rgba(255, 132, 46, ${alpha.toFixed(2)})`
            : `rgba(195, 225, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(px, py, 1.5, 1.5);
      }
      ctx.restore();
    }

    // Atualiza golpes e aplica dano/FX no meio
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
        const txtDano =
          g.vantagemElem === 'fraco'
            ? `${g.texto} FRACO!`
            : g.vantagemElem === 'resiste'
              ? `${g.texto} RESISTE`
              : g.texto;
        const corDano = g.vantagemElem === 'resiste' ? '#9ca3b8' : g.cor;
        this.poolDano.spawn(
          g.alvoX,
          g.alvoY - 40,
          txtDano,
          corDano,
          agoraMs,
          g.grande || g.vantagemElem === 'fraco'
        );
        if (g.ehJogador && !g.isSkill) {
          this.efeitos.push({
            tipo: 'slash',
            x: g.alvoX,
            y: g.alvoY,
            inicioMs: agoraMs,
            duracaoMs: 280,
          });
        }
        if (g.ehJogador && g.alvoUid) {
          if ((this.flashMonstrosAteMs.get(g.alvoUid) ?? 0) <= agoraMs) {
            this.flashMonstrosAteMs.set(g.alvoUid, agoraMs + 80);
          }
          const dx = g.alvoX - g.atacanteX;
          const dy = g.alvoY - g.atacanteY;
          const dist = Math.max(1, Math.hypot(dx, dy));
          this.recuoMonstros.set(g.alvoUid, {
            dx: (dx / dist) * 2,
            dy: (dy / dist) * 2,
            ateMs: agoraMs + 120,
          });
        } else if (!g.ehJogador) {
          if (this.flashJogadorAteMs <= agoraMs) {
            this.flashJogadorAteMs = agoraMs + 80;
          }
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

    // Poeira nos passos do jogador
    if (estado.jogadorAndando) {
      const passoIdx = Math.floor(agoraMs / 260);
      if (passoIdx !== this.ultimoPassoJog) {
        this.ultimoPassoJog = passoIdx;
        this.efeitos.push({
          tipo: 'smoke',
          x: jogXBase,
          y: jogYBase + 4,
          inicioMs: agoraMs,
          duracaoMs: 260,
        });
      }
    }

    if (
      !estado.emCidade &&
      !estado.emTorre &&
      !estado.masmorraAtiva &&
      !estado.raideAtiva &&
      estado.zonasAtivas &&
      estado.zonasAtivas.length > 0
    ) {
      ctx.save();
      for (const z of estado.zonasAtivas) {
        const zx = Math.round(z.x - camRenderX);
        const zy = Math.round(z.y - camRenderY);
        const corBorda =
          z.tipo === 'zona_abencoada'
            ? '#7cf2ff'
            : z.tipo === 'veio_dourado'
              ? '#ffd75e'
              : '#5fae4f';
        const corFundo =
          z.tipo === 'zona_abencoada'
            ? 'rgba(124, 242, 255, 0.14)'
            : z.tipo === 'veio_dourado'
              ? 'rgba(255, 215, 94, 0.10)'
              : 'rgba(95, 174, 79, 0.10)';
        ctx.fillStyle = corFundo;
        ctx.fillRect(zx, zy, z.w, z.h);
        ctx.strokeStyle = corBorda;
        ctx.lineWidth = z.tipo === 'zona_abencoada' ? 1.5 : 1;
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(agoraMs / 350);
        ctx.strokeRect(zx + 0.5, zy + 0.5, z.w - 1, z.h - 1);
        ctx.globalAlpha = 0.9;
        for (let p = 0; p < 5; p += 1) {
          const px =
            zx + 10 + ((p * 47 + Math.floor(agoraMs / 90)) % Math.max(20, z.w - 20));
          const py =
            zy +
            z.h -
            10 -
            ((p * 31 + Math.floor(agoraMs / 55)) % Math.max(20, z.h - 20));
          ctx.fillStyle = corBorda;
          ctx.fillRect(px, py, 2, 2);
        }
        ctx.save();
        ctx.translate(zx + 4, zy + 10);
        ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
        ctx.font = '700 11px "Nunito", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0d0b12';
        ctx.strokeText(z.nome, 0, 0);
        ctx.fillStyle = corBorda;
        ctx.fillText(z.nome, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }

    const entidades: EntidadeOrdenavel[] = [];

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
            ? Math.sin((t / 0.7) * Math.PI) * 12
            : Math.sin(((t - 0.7) / 0.3) * Math.PI) * 4;
        ly = baseY - salto;
      }

      const corRar = COR_RARIDADE_ICONE[loot.raridade ?? 'comum'];
      const sx = Math.round(lx - camRenderX);
      const sy = Math.round(ly - camRenderY);
      if (
        loot.raridade === 'raro' ||
        loot.raridade === 'lendario' ||
        loot.raridade === 'epico'
      ) {
        ctx.save();
        ctx.globalAlpha = 0.28 + Math.sin(agoraMs / 180) * 0.1;
        ctx.fillStyle = corRar;
        ctx.fillRect(sx - 2, sy - 42, 4, 42);
        ctx.restore();
      }

      entidades.push({
        y: ly,
        desenhar: () => {
          const pulso = 0.65 + 0.35 * Math.sin(agoraMs * 0.008);
          ctx.save();
          ctx.globalAlpha = pulso;
          ctx.fillStyle = corRar;
          ctx.beginPath();
          ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          const imgDrop = obterImagemUrl(iconeItem(loot.itemId));
          if (imgDrop) {
            ctx.drawImage(imgDrop, sx - 6, sy - 6, 12, 12);
          } else {
            ctx.fillRect(sx - 2, sy - 2, 4, 4);
          }
          ctx.restore();
          ctx.save();
          ctx.translate(sx, sy - 6);
          ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
          ctx.font = '700 11px "Nunito", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#000000';
          ctx.strokeText(loot.nome, 0, 0);
          ctx.fillStyle = '#fbf6ea';
          ctx.fillText(loot.nome, 0, 0);
          ctx.restore();
        },
      });
    }

    // Loots voando até o personagem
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
        lv.y + (jogYBase - lv.y) * t - camRenderY - Math.sin(t * Math.PI) * 10;
      entidades.push({
        y: jogYBase + 1,
        desenhar: () => {
          ctx.fillStyle = lv.cor;
          ctx.fillRect(Math.round(lx) - 1, Math.round(ly) - 1, 3, 3);
        },
      });
    }

    // Cartas girando no ar com brilho dourado
    for (let i = this.cartasCaindo.length - 1; i >= 0; i -= 1) {
      const cc = this.cartasCaindo[i];
      const dec = agoraMs - cc.inicioMs;
      if (dec >= cc.duracaoMs) {
        this.cartasCaindo.splice(i, 1);
        continue;
      }
      const t = dec / cc.duracaoMs;
      const arcY = Math.sin(Math.min(1, t * 1.4) * Math.PI) * 18;
      const sx = Math.round(cc.x - camRenderX);
      const sy = Math.round(cc.y - arcY - camRenderY - 6);
      const scaleX = Math.max(0.18, Math.abs(Math.cos(t * Math.PI * 5)));
      const alpha = t > 0.78 ? (1 - t) / 0.22 : 1;
      entidades.push({
        y: cc.y + 8,
        desenhar: () => {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(sx, sy);
          const raio = 11 + Math.sin(t * Math.PI * 4) * 2;
          const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, raio);
          grad.addColorStop(0, 'rgba(255, 215, 94, 0.9)');
          grad.addColorStop(1, 'rgba(255, 215, 94, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, raio, 0, Math.PI * 2);
          ctx.fill();
          ctx.scale(scaleX, 1);
          ctx.fillStyle = '#20182d';
          ctx.strokeStyle = '#ffd75e';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-5, -7, 10, 14);
          ctx.strokeRect(-5, -7, 10, 14);
          ctx.fillStyle = '#ffd75e';
          ctx.fillRect(-2, -3, 4, 6);
          ctx.restore();
        },
      });
    }

    // 2) Monstros morrendo
    for (let i = this.mortes.length - 1; i >= 0; i -= 1) {
      const dm = this.mortes[i];
      const dec = agoraMs - dm.inicioMs;
      if (dec >= 350) {
        this.mortes.splice(i, 1);
        continue;
      }
      const sx = Math.round(dm.x - camRenderX);
      const sy = Math.round(dm.y - camRenderY);
      entidades.push({
        y: dm.y,
        desenhar: () => {
          desenharMonstro(ctx, {
            tipo: 'monstro',
            id: dm.id,
            x: sx,
            y: sy,
            direcao: dm.direcao,
            anim: 'morrer',
            tempoSeg: dec / 1000,
            alpha: 1 - dec / 400,
          });
        },
      });
    }

    // 3) Monstros vivos (ou Prédios + NPCs quando em cidade)
    if (estado.emCidade) {
      for (const predio of PREDIOS_CIDADE) {
        const px = Math.round(predio.x - camRenderX);
        const py = Math.round(predio.y - camRenderY);
        entidades.push({
          y: predio.y,
          desenhar: () => {
            const imgPredio = obterImagemUrl(predio.imagem);
            if (!imgPredio) return;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.globalAlpha = 0.35;
            ctx.fillStyle = '#080e1d';
            ctx.beginPath();
            ctx.ellipse(
              px,
              py + 1,
              Math.round(predio.w * 0.42),
              Math.round(predio.w * 0.12),
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.drawImage(
              imgPredio,
              Math.round(px - predio.w / 2),
              Math.round(py - predio.h),
              predio.w,
              predio.h
            );
            ctx.restore();
          },
        });
      }
      for (const npc of NPCS_CIDADE) {
        const nx = Math.round(npc.x - camRenderX);
        const ny = Math.round(npc.y - camRenderY);
        entidades.push({
          y: npc.y,
          desenhar: () => {
            const imgNovo = npc.sprite ? obterImagemUrl(npc.sprite) : null;
            if (imgNovo) {
              const resp = 1.02 + 0.02 * Math.sin(((agoraMs / 1000 + npc.x * 0.1) * Math.PI * 2) / 1.6);
              ctx.save();
              ctx.fillStyle = 'rgba(8, 14, 29, 0.42)';
              ctx.beginPath();
              ctx.ellipse(nx, ny + 12, 16, 6, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.imageSmoothingEnabled = false;
              ctx.translate(nx, ny + 12);
              ctx.scale(1, resp);
              ctx.drawImage(
                imgNovo,
                -ESCALA_ATOR.npc / 2,
                -ESCALA_ATOR.npc,
                ESCALA_ATOR.npc,
                ESCALA_ATOR.npc
              );
              ctx.restore();
            } else {
              desenharAtorNinja(ctx, {
                tipo: 'classe',
                id: 'aprendiz',
                x: nx,
                y: ny,
                direcao: 0,
                anim: 'parado',
                tempoSeg: agoraMs / 1000,
                escala: ESCALA_ATOR.npc / 16,
              });
            }
            ctx.save();
            ctx.translate(nx, ny - 38);
            ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
            ctx.font = '700 11px "Nunito", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#000000';
            ctx.strokeText(npc.nome, 0, 0);
            ctx.fillStyle = '#ffd75e';
            ctx.fillText(npc.nome, 0, 0);
            const marca = opcoes?.marcadoresNpc?.[npc.id];
            if (marca) {
              const bob = Math.sin(agoraMs / 200) * 2.5;
              ctx.font = '800 16px "Nunito", sans-serif';
              ctx.strokeText(marca, 0, -14 + bob);
              ctx.fillStyle = marca === '?' ? '#8fdc5a' : '#ffd75e';
              ctx.fillText(marca, 0, -14 + bob);
            }
            ctx.restore();
          },
        });
      }
    }

    for (const m of estado.monstrosNoMapa) {
      if (!m.vivo || estado.emCidade) continue;
      const mxBase = m.anteriorX + (m.x - m.anteriorX) * tInterp;
      const myBase = m.anteriorY + (m.y - m.anteriorY) * tInterp;

      const recuo = this.recuoMonstros.get(m.uid);
      const recX = recuo && agoraMs < recuo.ateMs ? recuo.dx : 0;
      const recY = recuo && agoraMs < recuo.ateMs ? recuo.dy : 0;

      const sx = Math.round(mxBase + recX - camRenderX);
      const sy = Math.round(myBase + recY - camRenderY);
      const flash = (this.flashMonstrosAteMs.get(m.uid) ?? 0) > agoraMs;
      const atacando = (this.monstroAtaqueAteMs.get(m.uid) ?? 0) > agoraMs;
      const animM: AnimNinja = atacando
        ? 'atacar'
        : m.andando
          ? 'andar'
          : 'parado';
      const dirM = m.andando
        ? calcularDirecao4(m.x - m.anteriorX, m.y - m.anteriorY)
        : calcularDirecao4(jogXBase - mxBase, jogYBase - myBase);

      const fadeIn = Math.min(
        1,
        (agoraMs - (this.spawnFadeInicioMs.get(m.uid) ?? 0)) / 300
      );

      entidades.push({
        y: myBase,
        desenhar: () => {
          const altMob = m.isChefe
            ? ESCALA_ATOR.chefe
            : ehMonstroVoador(m.definicao.id)
              ? ESCALA_ATOR.monstroVoador
              : ESCALA_ATOR.monstroComum;

          if (m.uid === estado.alvoMonstroUid) {
            ctx.strokeStyle = '#5fd3f5';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 2, altMob * 0.42, altMob * 0.14, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (m.isChefe) {
            const p = 0.35 + 0.15 * Math.sin(agoraMs / 180);
            ctx.save();
            const gChefe = ctx.createRadialGradient(sx, sy, 2, sx, sy, 18);
            gChefe.addColorStop(0, `rgba(142, 27, 42, ${p})`);
            gChefe.addColorStop(1, 'rgba(13, 11, 18, 0)');
            ctx.fillStyle = gChefe;
            ctx.beginPath();
            ctx.arc(sx, sy, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (m.isDourado) {
            const p = 0.4 + 0.2 * Math.sin(agoraMs / 150);
            ctx.save();
            const gGold = ctx.createRadialGradient(sx, sy, 2, sx, sy, 14);
            gGold.addColorStop(0, `rgba(255, 215, 94, ${p})`);
            gGold.addColorStop(1, 'rgba(255, 215, 94, 0)');
            ctx.fillStyle = gGold;
            ctx.beginPath();
            ctx.arc(sx, sy, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          const ok = desenharMonstro(ctx, {
            tipo: 'monstro',
            id: m.definicao.id,
            x: sx,
            y: sy,
            direcao: dirM,
            anim: animM,
            tempoSeg: (agoraMs + m.uid * 170) / 1000,
            flashBranco: flash,
            alpha: fadeIn,
            escala: 1,
            isElite: m.isElite,
            isChefe: m.isChefe,
            elemento: m.definicao.elemento,
          });
          if (!ok) {
            ctx.fillStyle = flash
              ? '#fbf6ea'
              : obterCorMonstro(m.definicao.id, m.isElite);
            ctx.beginPath();
            ctx.arc(sx, sy, 6, 0, Math.PI * 2);
            ctx.fill();
          }

          const statuses = m.statusAtivos ?? [];
          if (statuses.some((s) => s.tipo === 'veneno')) {
            const pv = 0.22 + 0.14 * Math.sin(agoraMs / 140);
            ctx.save();
            ctx.fillStyle = `rgba(95, 174, 79, ${pv.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sx, sy - 2, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (statuses.some((s) => s.tipo === 'congelar')) {
            ctx.save();
            ctx.fillStyle = 'rgba(95, 211, 245, 0.35)';
            ctx.fillRect(sx - 6, sy - 9, 12, 14);
            ctx.restore();
          }
          if (statuses.some((s) => s.tipo === 'atordoar')) {
            ctx.save();
            ctx.fillStyle = '#ffd75e';
            for (let sIdx = 0; sIdx < 3; sIdx += 1) {
              const ang = agoraMs / 170 + (sIdx * Math.PI * 2) / 3;
              const starX = sx + Math.cos(ang) * 6;
              const starY = sy - 11 + Math.sin(ang) * 2;
              ctx.fillRect(Math.round(starX) - 1, Math.round(starY) - 1, 2, 2);
            }
            ctx.restore();
          }

          if (mostrarHp) {
            const w = m.isChefe ? 48 : 30;
            const pct = Math.max(0, m.hpAtual / m.hpMaximo);
            const hpY = sy - altMob - 6;
            ctx.fillStyle = '#0d0b12';
            ctx.fillRect(sx - w / 2 - 1, hpY, w + 2, 4);
            ctx.fillStyle = m.isDourado
              ? '#ffd75e'
              : m.isElite
                ? '#ffd75e'
                : '#e8505b';
            ctx.fillRect(sx - w / 2, hpY + 0.5, w * pct, 3);
          }

          if (statuses.length > 0) {
            this.desenharBadgesStatus(
              ctx,
              sx,
              sy - altMob - 14,
              statuses.map((s) => ({
                simbolo:
                  s.tipo === 'veneno'
                    ? '☠'
                    : s.tipo === 'atordoar'
                      ? '⚡'
                      : s.tipo === 'congelar'
                        ? '❄'
                        : '🩸',
                cor:
                  s.tipo === 'veneno'
                    ? '#5fae4f'
                    : s.tipo === 'atordoar'
                      ? '#ffd75e'
                      : s.tipo === 'congelar'
                        ? '#5fd3f5'
                        : '#e8505b',
                seg: Math.max(1, Math.ceil(s.ticksRestantes / 20)),
              }))
            );
          }

          if (mostrarNomes) {
            ctx.save();
            ctx.translate(sx, sy + 11);
            ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
            ctx.font = '700 11px "Nunito", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#000000';
            ctx.strokeText(m.definicao.nome, 0, 0);
            ctx.fillStyle = '#e8ecf8';
            ctx.fillText(m.definicao.nome, 0, 0);
            ctx.restore();
          }
        },
      });
    }

    // 4) Jogador
    const jx = Math.round(jogXBase + avancoJogX - camRenderX);
    const jy = Math.round(
      jogYBase + avancoJogY + (estado.sentado ? 2 : 0) - camRenderY
    );
    const jogAtacando = agoraMs < this.jogadorAtaqueAteMs;
    const animJog: AnimNinja = jogAtacando
      ? 'atacar'
      : estado.jogadorAndando
        ? 'andar'
        : 'parado';
    const dirJog = estado.jogadorAndando
      ? calcularDirecao4(
          estado.jogadorX - estado.jogadorAnteriorX,
          estado.jogadorY - estado.jogadorAnteriorY
        )
      : calcularDirecao4(estado.ultimoAlvoX - jogXBase, estado.ultimoAlvoY - jogYBase);
    const flashJog = agoraMs < this.flashJogadorAteMs;

    entidades.push({
      y: jogYBase,
      desenhar: () => {
        if (personagem.mascoteAtivoId && !estado.emCidade) {
          const defPet = buscarMascotePorId(personagem.mascoteAtivoId);
          const estPet = personagem.mascotes?.[personagem.mascoteAtivoId];
          if (defPet) {
            const petX = jx + (dirJog === 2 ? 14 : -14);
            const petY = jy + 3;
            desenharMonstro(ctx, {
              tipo: 'monstro',
              id: defPet.monstroId,
              x: petX,
              y: petY,
              direcao: dirJog,
              anim: estado.jogadorAndando ? 'andar' : 'parado',
              tempoSeg: agoraMs / 1000 + 0.5,
              escala: estPet?.evoluido ? 0.72 : 0.55,
              paletaFiltro: estPet?.evoluido ? 'hue-rotate(30deg) saturate(1.3)' : undefined,
            });
            if (agoraMs < this.petCoracaoAteMs) {
              ctx.save();
              ctx.translate(petX, petY - 12 - ((this.petCoracaoAteMs - agoraMs) < 1200 ? 0 : 1));
              ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
              ctx.font = '700 13px "Nunito", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#ff6b8b';
              ctx.fillText('♥', 0, 0);
              ctx.restore();
            } else {
              const ciclo = agoraMs % 9500;
              if (ciclo < 1700) {
                const emotes = ['♪', '♥', '!'];
                const emote = emotes[Math.floor(agoraMs / 9500) % emotes.length];
                ctx.save();
                ctx.translate(petX, petY - 11);
                ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
                ctx.fillStyle = 'rgba(20, 17, 30, 0.88)';
                ctx.strokeStyle = '#ffd75e';
                ctx.lineWidth = 1.5;
                ctx.fillRect(-9, -12, 18, 13);
                ctx.strokeRect(-9, -12, 18, 13);
                ctx.font = '700 10px "Nunito", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#fbf6ea';
                ctx.fillText(emote, 0, -2);
                ctx.restore();
              }
            }
          }
        }
        if (agoraMs < this.levelUpAteMs) {
          const p = 1 - (this.levelUpAteMs - agoraMs) / 1400;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p) * 0.5;
          ctx.fillStyle = '#ffd75e';
          ctx.fillRect(jx - 8, 0, 16, jy + 6);
          ctx.restore();
        }

        if ((personagem.renascimentos ?? 0) >= 5) {
          const pulse = 0.35 + Math.sin(agoraMs / 240) * 0.15;
          ctx.save();
          ctx.strokeStyle = `rgba(255, 215, 94, ${pulse})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(jx, jy + 1, 9, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const nivelRefinoArma = personagem.equipamentos.arma?.nivelRefino ?? 0;
        if (nivelRefinoArma >= 4) {
          desenharBrilhoRefino(ctx, jx, jy - 2, 14, nivelRefinoArma, agoraMs);
        }

        if (!jogAtacando && personagem.montariaAtivaId) {
          const defMont = CATALOGO_MONTARIAS.find(
            (x) => x.id === personagem.montariaAtivaId
          );
          if (defMont) {
            const imgMount = obterImagemUrl(
              `${import.meta.env.BASE_URL}assets/ninja/Actor/Animal/${defMont.pastaAnimal}/SpriteSheet.png`
            );
            if (imgMount) {
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(imgMount, 0, 0, 16, 16, jx - 8, jy - 5, 16, 16);
              ctx.restore();
            }
          }
        }

        const ok = desenharAtorNinja(ctx, {
          tipo: 'classe',
          id: personagem.classe,
          visualAprendizId: personagem.visualAprendizId,
          paletaFiltro: montarFiltroPaleta(
            personagem.paletaCabelo,
            personagem.paletaRoupa
          ),
          x: jx,
          y: jy,
          direcao: dirJog,
          anim: animJog,
          tempoSeg: agoraMs / 1000,
          flashBranco: flashJog,
          alpha: 1,
          escala: ESCALA_ATOR.heroi / 16,
          visualEquipado: obterVisualEquipamentoPersonagem(
            personagem.equipamentos,
            Boolean(opcoes?.esconderChapeu)
          ),
        });
        if (!ok) {
          const vc = obterVisualClasse(personagem.classe);
          ctx.fillStyle = vc.cor;
          ctx.beginPath();
          ctx.arc(jx, jy, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        if (jogAtacando && nivelRefinoArma >= 10) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `hsla(${Math.floor(agoraMs / 3) % 360}, 95%, 65%, 0.85)`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(jx, jy - 2, 13, -0.8, 0.9);
          ctx.stroke();
          ctx.restore();
        }

        const nomeExibido = estado.sentado
          ? `${personagem.nome} (Sentado)`
          : personagem.nome;
        ctx.save();
        ctx.translate(jx, jy - 36);
        ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
        ctx.font = '700 12px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(nomeExibido, 0, 0);
        ctx.fillStyle = '#fbf6ea';
        ctx.fillText(nomeExibido, 0, 0);
        if (personagem.titulo) {
          ctx.font = '700 10px "Nunito", sans-serif';
          ctx.strokeText(`[${personagem.titulo}]`, 0, -13);
          ctx.fillStyle = '#ffd75e';
          ctx.fillText(`[${personagem.titulo}]`, 0, -13);
        }
        ctx.restore();

        const badgesJog: { simbolo: string; cor: string; seg: number }[] = [];
        const xpAte = personagem.buffsTemporarios?.xpAteMs ?? 0;
        if (xpAte > agoraMs) {
          badgesJog.push({
            simbolo: '✦',
            cor: '#ffd75e',
            seg: Math.max(1, Math.ceil((xpAte - agoraMs) / 1000)),
          });
        }
        const cartaAte = personagem.buffsTemporarios?.cartaAteMs ?? 0;
        if (cartaAte > agoraMs) {
          badgesJog.push({
            simbolo: '★',
            cor: '#5fd3f5',
            seg: Math.max(1, Math.ceil((cartaAte - agoraMs) / 1000)),
          });
        }
        if (badgesJog.length > 0) {
          this.desenharBadgesStatus(ctx, jx, jy - 48, badgesJog);
        }

        if (agoraMs < this.skillAteMs && this.skillTexto) {
          const rest = (this.skillAteMs - agoraMs) / 800;
          const imgSk = this.skillId
            ? obterImagemUrl(iconeSkill(this.skillId))
            : null;
          if (imgSk) {
            const wTxt = ctx.measureText(this.skillTexto).width;
            ctx.drawImage(imgSk, jx - wTxt / 2 - 12, jy - 58, 10, 10);
          }
          ctx.fillStyle = '#0d0b12';
          ctx.fillText(this.skillTexto, jx + 0.5, jy - 50);
          ctx.fillStyle = '#ffd75e';
          ctx.fillText(this.skillTexto, jx, jy - 50.5);
          ctx.fillStyle = '#0d0b12';
          ctx.fillRect(jx - 16, jy - 46, 32, 3);
          ctx.fillStyle = '#5fd3f5';
          ctx.fillRect(jx - 16, jy - 46, 32 * (1 - rest), 2.5);
        }
      },
    });

    // 4b) Outros jogadores no mapa (máx 30 mais próximos, com interpolação e balão)
    if (mostrarOutros && outrosJogadores.length > 0) {
      const ativos = outrosJogadores
        .filter((j) => agoraMs - j.atualizadoEmMs < 15000)
        .sort(
          (a, b) =>
            Math.hypot(a.x - jogXBase, a.y - jogYBase) -
            Math.hypot(b.x - jogXBase, b.y - jogYBase)
        )
        .slice(0, 30);

      for (const rem of ativos) {
        const cur = this.posRemotaInterp.get(rem.userId) ?? {
          x: rem.x,
          y: rem.y,
        };
        cur.x += (rem.x - cur.x) * 0.22;
        cur.y += (rem.y - cur.y) * 0.22;
        this.posRemotaInterp.set(rem.userId, cur);

        const rx = Math.round(cur.x - camRenderX);
        const ry = Math.round(cur.y - camRenderY);
        if (rx < -24 || rx > viewMundoW + 24 || ry < -24 || ry > viewMundoH + 24) {
          continue;
        }
        entidades.push({
          y: cur.y,
          desenhar: () => {
            desenharAtorNinja(ctx, {
              tipo: 'classe',
              id: rem.classe,
              visualAprendizId: rem.visual,
              paletaFiltro: montarFiltroPaleta(
                rem.paletaCabelo,
                rem.paletaRoupa
              ),
              x: rx,
              y: ry,
              direcao: (rem.direcao as Direcao4) ?? 0,
              anim: rem.anim ?? 'parado',
              tempoSeg: agoraMs / 1000,
              alpha: 0.94,
              escala: ESCALA_ATOR.jogador / 16,
              visualEquipado: rem.visualEquipado,
            });
            if (mostrarNomes) {
              ctx.save();
              ctx.translate(rx, ry - 36);
              ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
              ctx.font = '700 11px "Nunito", sans-serif';
              ctx.textAlign = 'center';
              ctx.lineJoin = 'round';
              ctx.lineWidth = 3;
              ctx.strokeStyle = '#000000';
              const rotulo = rem.guilda ? `[${rem.guilda}] ${rem.nick}` : rem.nick;
              ctx.strokeText(rotulo, 0, 0);
              ctx.fillStyle = rem.guilda ? '#8be9fd' : '#d8e2ff';
              ctx.fillText(rotulo, 0, 0);
              if (rem.titulo) {
                ctx.font = '700 10px "Nunito", sans-serif';
                ctx.strokeText(`[${rem.titulo}]`, 0, -13);
                ctx.fillStyle = '#ffd75e';
                ctx.fillText(`[${rem.titulo}]`, 0, -13);
              }
              ctx.restore();
            }
            if (rem.fala && rem.falaAteMs && agoraMs < rem.falaAteMs) {
              ctx.save();
              ctx.translate(rx, ry - 22);
              ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
              ctx.font = '600 10px "Nunito", sans-serif';
              const wBal = Math.min(140, Math.max(36, ctx.measureText(rem.fala).width + 12));
              ctx.fillStyle = 'rgba(13, 11, 18, 0.9)';
              ctx.strokeStyle = '#ffd75e';
              ctx.lineWidth = 1.5;
              ctx.fillRect(-wBal / 2, -14, wBal, 16);
              ctx.strokeRect(-wBal / 2, -14, wBal, 16);
              ctx.textAlign = 'center';
              ctx.fillStyle = '#fbf6ea';
              ctx.fillText(rem.fala.slice(0, 26), 0, -2);
              ctx.restore();
            }
          },
        });
      }
    }

    const propsAltos =
      estado.emCidade || cenarioWebp
        ? []
        : obterPropsAltosMapaNinja(mapaAtual, MAPA_LARGURA, MAPA_ALTURA);
    for (const prop of propsAltos) {
      const px = Math.round(prop.x - prop.cfg.w / 2 - camRenderX);
      const py = Math.round(prop.y - prop.cfg.h - camRenderY);
      if (
        px + prop.cfg.w < 0 ||
        px > viewMundoW ||
        py + prop.cfg.h < 0 ||
        py > viewMundoH
      ) {
        continue;
      }
      entidades.push({
        y: prop.y,
        desenhar: () => {
          ctx.drawImage(
            prop.img,
            prop.cfg.x,
            prop.cfg.y,
            prop.cfg.w,
            prop.cfg.h,
            px,
            py,
            prop.cfg.w,
            prop.cfg.h
          );
        },
      });
    }

    entidades.sort((a, b) => a.y - b.y);
    for (const ent of entidades) {
      ent.desenhar();
    }

    // FX do pack (Slash / Magic / Smoke)
    for (let i = this.efeitos.length - 1; i >= 0; i -= 1) {
      const fx = this.efeitos[i];
      const dec = agoraMs - fx.inicioMs;
      if (dec >= fx.duracaoMs) {
        this.efeitos.splice(i, 1);
        continue;
      }
      desenharFxNinja(
        ctx,
        fx.tipo,
        fx.x - camRenderX,
        fx.y - camRenderY,
        dec / fx.duracaoMs,
        fx.escala ?? 1
      );
    }

    if (mostrarDano) {
      this.poolDano.atualizarEDesenhar(ctx, camRenderX, camRenderY, agoraMs);
    }

    // Visuais de eventos de mapa (Horda, Hora Dourada, Seta Monstro Dourado)
    if (estado.eventoMapa?.tipo === 'horda' && !estado.emCidade) {
      ctx.save();
      const vig = ctx.createRadialGradient(
        viewMundoW / 2,
        viewMundoH / 2,
        viewMundoH * 0.28,
        viewMundoW / 2,
        viewMundoH / 2,
        viewMundoW * 0.65
      );
      vig.addColorStop(0, 'rgba(170, 20, 30, 0)');
      vig.addColorStop(1, 'rgba(170, 20, 30, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewMundoW, viewMundoH);
      ctx.restore();
    }

    if (estado.raideAtiva && estado.raideAtiva.areasPerigo.length > 0) {
      ctx.save();
      for (const area of estado.raideAtiva.areasPerigo) {
        const ax = area.x - camRenderX;
        const ay = area.y - camRenderY;
        const prog = 1 - area.ticksRestantes / Math.max(1, area.ticksTotal);
        ctx.fillStyle = 'rgba(232, 80, 91, 0.25)';
        ctx.beginPath();
        ctx.arc(ax, ay, area.raio, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff4d5a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 77, 90, 0.35)';
        ctx.beginPath();
        ctx.arc(ax, ay, Math.max(2, area.raio * prog), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (estado.emTorre) {
      const tochas = [
        [MAPA_LARGURA / 2 - 120, MAPA_ALTURA / 2 - 90],
        [MAPA_LARGURA / 2 + 120, MAPA_ALTURA / 2 - 90],
        [MAPA_LARGURA / 2 - 120, MAPA_ALTURA / 2 + 80],
        [MAPA_LARGURA / 2 + 120, MAPA_ALTURA / 2 + 80],
      ];
      ctx.save();
      for (let idx = 0; idx < tochas.length; idx += 1) {
        const [tx, ty] = tochas[idx];
        const sxT = tx - camRenderX;
        const syT = ty - camRenderY - 4;
        const flicker = 26 + Math.sin(agoraMs / 130 + idx * 1.7) * 4;
        const grad = ctx.createRadialGradient(sxT, syT, 1, sxT, syT, flicker);
        grad.addColorStop(0, 'rgba(255, 145, 50, 0.52)');
        grad.addColorStop(1, 'rgba(255, 100, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sxT, syT, flicker, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff9d3b';
        ctx.fillRect(Math.round(sxT) - 1, Math.round(syT) - 2, 2, 3);
      }
      ctx.restore();
    } else if (
      estado.eventoMapa?.tipo === 'hora_dourada' &&
      !estado.emCidade &&
      !this.prefereMovimentoReduzido()
    ) {
      ctx.save();
      const t = agoraMs / 1000;
      for (let i = 0; i < 18; i += 1) {
        const px = ((i * 67 + Math.floor(t * 14)) % viewMundoW);
        const py = viewMundoH - ((i * 43 + Math.floor(t * 18)) % viewMundoH);
        const alpha = 0.4 + 0.35 * Math.sin(t * 3 + i);
        ctx.fillStyle = `rgba(255, 215, 94, ${alpha.toFixed(2)})`;
        ctx.fillRect(px, py, 2, 2);
      }
      ctx.restore();
    }

    const dourado = estado.monstrosNoMapa.find((m) => m.vivo && m.isDourado);
    if (dourado && !estado.emCidade) {
      const dx = dourado.x - camRenderX;
      const dy = dourado.y - camRenderY;
      if (dx < 8 || dx > viewMundoW - 8 || dy < 8 || dy > viewMundoH - 8) {
        const cx = viewMundoW / 2;
        const cy = viewMundoH / 2;
        const ang = Math.atan2(dy - cy, dx - cx);
        const edgeX = Math.max(12, Math.min(viewMundoW - 12, dx));
        const edgeY = Math.max(12, Math.min(viewMundoH - 12, dy));
        ctx.save();
        ctx.translate(edgeX, edgeY);
        ctx.rotate(ang);
        ctx.fillStyle = '#ffd75e';
        ctx.strokeStyle = '#0d0b12';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(-4, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (opcoes?.editorColisao) {
      const cId = estado.emCidade ? 'cidade-aurora' : mapaAtual.id;
      const startCol = Math.max(0, Math.floor(camRenderX / 16));
      const endCol = Math.min(63, Math.ceil((camRenderX + viewMundoW) / 16));
      const startRow = Math.max(0, Math.floor(camRenderY / 16));
      const endRow = Math.min(39, Math.ceil((camRenderY + viewMundoH) / 16));
      ctx.save();
      ctx.lineWidth = 1 / this.zoomAtual;
      for (let r = startRow; r <= endRow; r += 1) {
        for (let c = startCol; c <= endCol; c += 1) {
          const sx = c * 16 - camRenderX;
          const sy = r * 16 - camRenderY;
          if (celulaBloqueadaNoMapa(cId, c, r)) {
            ctx.fillStyle = 'rgba(244, 109, 132, 0.45)';
            ctx.fillRect(sx, sy, 16, 16);
          }
          ctx.strokeStyle = 'rgba(173, 184, 210, 0.25)';
          ctx.strokeRect(sx, sy, 16, 16);
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private desenharBadgesStatus(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    badges: { simbolo: string; cor: string; seg: number }[]
  ): void {
    const gap = 22;
    const totalW = badges.length * gap;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / this.zoomAtual, 1 / this.zoomAtual);
    ctx.font = '700 9px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < badges.length; i += 1) {
      const b = badges[i];
      const bx = -totalW / 2 + gap / 2 + i * gap;
      ctx.fillStyle = 'rgba(13, 11, 18, 0.86)';
      ctx.fillRect(bx - 10, -9, 20, 11);
      ctx.strokeStyle = b.cor;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 10, -9, 20, 11);
      ctx.fillStyle = b.cor;
      ctx.fillText(`${b.simbolo}${b.seg}`, bx, 0);
    }
    ctx.restore();
  }
}
