import {
  encerrarSessaoAnalise,
  iniciarNovaSessaoAnalise,
  registrarEventoAnalise,
  type EstadoAnalise,
} from './analytics';
import type { ConfiguracaoBot } from './bot';
import { registrarCartaObtida } from './cards';
import { ganharXpBase, ganharXpClasse } from './character';
import { registrarAbateContrato, type EstadoQuadroContratos } from './contracts';
import type { TipoFxNinja } from './data/arte';
import { buscarCartaPorMonstroId } from './data/cards';
import {
  buscarHabilidadeClasse,
  type DefinicaoHabilidade,
} from './data/classes';
import { buscarDefinicaoItem, type RaridadeItem } from './data/items';
import { somarBonusRunasEquipamentos } from './runes';
import { celulaBloqueadaNaCidade } from './data/cidade';
import { celulaBloqueadaNoMapa } from './data/colisoes';
import {
  buscarMasmorraPorId,
  type EstadoMasmorras,
} from './data/dungeons';
import {
  chaveMasmorraParaMapa,
  concederBauMasmorra,
} from './dungeons';
import { custoTeleporteMapa } from './economy';
import {
  CONFIG_DIFICULDADE,
  obterModificadoresPesadeloSemana,
  type DificuldadeEndgame,
} from './endgame';
import { obterRatesAtuais } from './data/rates';
import {
  RAIDE_COLOSSO_ECLIPSE,
  concluirRaideSemanal,
  type EstadoRaideSemanal,
} from './raids';
import {
  TICKS_ROTACAO_ZONA_ABENCOADA,
  criarDefinicaoZona,
  nivelEfetivoMonstroNoPonto,
  obterZonaNoPonto,
  sortearZonaAbencoada,
  type ZonaBonusMapa,
} from './zones';
import {
  MAPAS,
  buscarMapaPorId,
  obterElementoMonstro,
  type DefinicaoMapa,
  type DefinicaoMonstro,
} from './data/maps';
import { COR_ELEMENTO, type Elemento } from './data/skills';
import { melhoresFontesItem } from './drops';
import {
  atributosEfetivos,
  calcularEstatisticas,
  calcularModificadoresCartasCombate,
  elementoAtaqueJogador,
  multiplicadorDiferencaNivel,
  multiplicadorElemental,
} from './formulas';
import {
  adicionarItemMochila,
  calcularPesoAtual,
  calcularPesoMaximo,
  comprarItemLoja,
  contarItemPorId,
  usarConsumivel,
  venderTodosMateriais,
} from './inventory';
import { calcularBonusDiario, registrarAbateDiario } from './journal';
import { encontrarCaminhoAStar, type CelulaGrid } from './pathfinding';
import { bonusXpAlmasPercent } from './rebirth';
import { tentarCapturarMascote } from './pets';
import { proximoRng, rngInteiro } from './rng';
import { registrarAbateProvaClasse } from './skills';
import {
  concederRecompensasAndarTorre,
  simularOndaTorre,
  type EstadoTorre,
} from './tower';
import type { Personagem } from './types';

export type SeloRisco = 'Seguro' | 'Cuidado' | 'Arriscado';

export type StatusEfeito = 'veneno' | 'atordoar' | 'congelar' | 'sangramento';

export type TipoEventoMapa =
  | 'horda'
  | 'hora_dourada'
  | 'monstro_dourado'
  | 'invasao';

export interface EventoMapaAtivo {
  tipo: TipoEventoMapa;
  nome: string;
  descricao: string;
  ticksRestantes: number;
}

export interface StatusAtivo {
  tipo: StatusEfeito;
  ticksRestantes: number;
  danoPorSegundo?: number;
}

export interface MonstroNoMapa {
  uid: number;
  definicao: DefinicaoMonstro;
  x: number;
  y: number;
  anteriorX: number;
  anteriorY: number;
  andando: boolean;
  caminho: CelulaGrid[];
  acumuladorMovMs: number;
  ticksAteVagar: number;
  hpAtual: number;
  hpMaximo: number;
  isElite: boolean;
  isChefe?: boolean;
  isDourado?: boolean;
  isEventoTemp?: boolean;
  isZonaAbencoadaExtra?: boolean;
  ticksRestantesDespawn?: number;
  vivo: boolean;
  ticksRespawnRestantes: number;
  acumuladorAtaque: number;
  statusAtivos?: StatusAtivo[];
}

export interface LootNoChao {
  uid: number;
  itemId: string;
  nome: string;
  raridade: RaridadeItem;
  x: number;
  y: number;
  origemX: number;
  origemY: number;
  criadoTick: number;
}

export interface ItemColetadoResumo {
  itemId: string;
  nome: string;
  quantidade: number;
}

export interface ContadoresSessaoBot {
  abates: number;
  pocoesHpUsadas: number;
  pocoesSpUsadas: number;
  itensColetados: number;
  idasCidade: number;
}

export interface EventoVisualCombate {
  id: number;
  tipo:
    | 'dano'
    | 'dano_recebido'
    | 'critico'
    | 'skill'
    | 'cura'
    | 'erro'
    | 'nivel'
    | 'loot'
    | 'carta'
    | 'chefe_spawn'
    | 'evento_inicio'
    | 'morte_monstro'
    | 'coleta';
  x: number;
  y: number;
  texto: string;
  cor?: string;
  vantagemElem?: 'fraco' | 'resiste';
  habilidadeNome?: string;
  skillId?: string;
  fxTipo?: TipoFxNinja;
  atacanteX?: number;
  atacanteY?: number;
  alvoX?: number;
  alvoY?: number;
  duracaoGolpeMs?: number;
  atrasoMs?: number;
  alvoUid?: number;
  spriteId?: string;
  raridade?: RaridadeItem;
  ticksRestantes: number;
}

export interface EstadoCaca {
  seed: number;
  proximoUid: number;
  mapaAtualId: string;
  emCidade: boolean;
  cacando: boolean;
  sentado: boolean;
  jogadorX: number;
  jogadorY: number;
  jogadorAnteriorX: number;
  jogadorAnteriorY: number;
  jogadorAndando: boolean;
  caminhoJogador: CelulaGrid[];
  acumuladorMovJogadorMs: number;
  velocidadeJogadorMsPorCelula: number;
  alvoMonstroUid: number | null;
  alvoLootUid: number | null;
  monstrosNoMapa: MonstroNoMapa[];
  lootsNoChao: LootNoChao[];
  ticksRecuperacaoRestantes: number;
  ticksReabastecendoCidade: number;
  monstrosComunsMortos: number;
  totalAbates: number;
  pocoesHp: number;
  pocoesSp: number;
  pesoAtual: number;
  pesoMaximo: number;
  acumuladorAtaqueJogador: number;
  tickAtual: number;
  recargaHabilidades: Record<string, number>;
  acaoAtualBot: string;
  destaqueCarta: {
    cartaId: string;
    nome: string;
    efeitoDescricao: string;
  } | null;
  eventosVisuais: EventoVisualCombate[];
  ultimoAtaqueTick: number;
  ultimoAlvoX: number;
  ultimoAlvoY: number;
  contadoresSessao: ContadoresSessaoBot;
  logCombate: string[];
  itensColetados: Record<string, ItemColetadoResumo>;
  abatesPorMapa?: Record<string, number>;
  avisoChefe?: string | null;
  chefesDerrotados?: Record<string, number>;
  eventoMapa?: EventoMapaAtivo | null;
  ticksAteEventoMapa?: number;
  zonasAtivas?: ZonaBonusMapa[];
  ticksAteRotacaoZona?: number;
  avisoZonaAbencoadaPendente?: string | null;
  emTorre?: boolean;
  torreAndar?: number;
  torreTicksAndar?: number;
  torrePausaTicks?: number;
  torreResumoAndar?: { andar: number; recompensas: string[] } | null;
  torreDerrota?: boolean;
  masmorraAtiva?: {
    masmorraId: string;
    sala: 1 | 2 | 3;
    ticksRestantes: number;
    ticksDecorridos: number;
    membrosGrupo: number;
    dificuldade?: DificuldadeEndgame;
  } | null;
  raideAtiva?: {
    raideId: string;
    fase: 1 | 2 | 3;
    ticksDecorridos: number;
    membrosGrupo: number;
    dificuldade?: DificuldadeEndgame;
    addsInvocados: boolean;
    areasPerigo: Array<{
      id: number;
      x: number;
      y: number;
      raio: number;
      ticksRestantes: number;
      ticksTotal: number;
    }>;
  } | null;
  bonusGrupoXpPercent?: number;
  modoRapido?: boolean;
}

export const TAMANHO_CELULA = 16;
export const GRID_COLS = 64;
export const GRID_ROWS = 40;
export const MAPA_LARGURA = GRID_COLS * TAMANHO_CELULA; // 1024 px
export const MAPA_ALTURA = GRID_ROWS * TAMANHO_CELULA; // 640 px
export const VIEW_LARGURA = 640;
export const VIEW_ALTURA = 360;

export const DURACAO_TICK_MS = 50; // Passo fixo de 50ms (20 ticks/s)
export const TICKS_RECUPERACAO_MORTE = 100; // 5s
const TICKS_RESPAWN_MONSTRO = 60; // 3s
const TICKS_REABASTECER_CIDADE = 40; // 2s

const QUANTIDADE_MONSTROS_MAPA = 12;
const ALCANCE_ATAQUE = 52;
const ALCANCE_COLETA = 28;
const ALCANCE_AGRO = 128; // ~8 células
const DISTANCIA_MINIMA_MONSTROS = 42;
const DISTANCIA_MINIMA_MONSTROS_SQ = DISTANCIA_MINIMA_MONSTROS * DISTANCIA_MINIMA_MONSTROS;
const MAX_LINHAS_LOG = 30;

function celulaParaPx(cel: number): number {
  return cel * TAMANHO_CELULA + TAMANHO_CELULA / 2;
}

function pxParaCelula(px: number, maxCel: number): number {
  return Math.max(0, Math.min(maxCel - 1, Math.floor(px / TAMANHO_CELULA)));
}

export function criarEstadoCaca(seedInicial = 133742): EstadoCaca {
  const cx = celulaParaPx(28);
  const cy = celulaParaPx(18);

  const estado: EstadoCaca = {
    seed: seedInicial,
    proximoUid: 1,
    mapaAtualId: MAPAS[0].id,
    emCidade: true,
    cacando: false,
    sentado: false,
    jogadorX: cx,
    jogadorY: cy,
    jogadorAnteriorX: cx,
    jogadorAnteriorY: cy,
    jogadorAndando: false,
    caminhoJogador: [],
    acumuladorMovJogadorMs: 0,
    velocidadeJogadorMsPorCelula: 150,
    alvoMonstroUid: null,
    alvoLootUid: null,
    monstrosNoMapa: [],
    lootsNoChao: [],
    ticksRecuperacaoRestantes: 0,
    ticksReabastecendoCidade: 0,
    monstrosComunsMortos: 0,
    totalAbates: 0,
    pocoesHp: 20,
    pocoesSp: 10,
    pesoAtual: 30,
    pesoMaximo: 200,
    acumuladorAtaqueJogador: 0,
    tickAtual: 0,
    recargaHabilidades: {},
    acaoAtualBot: 'Descansando na cidade',
    destaqueCarta: null,
    eventosVisuais: [],
    ultimoAtaqueTick: -100,
    ultimoAlvoX: cx,
    ultimoAlvoY: cy,
    contadoresSessao: {
      abates: 0,
      pocoesHpUsadas: 0,
      pocoesSpUsadas: 0,
      itensColetados: 0,
      idasCidade: 0,
    },
    abatesPorMapa: {},
    avisoChefe: null,
    chefesDerrotados: {},
    logCombate: ['Você está descansando na cidade inicial.'],
    itensColetados: {},
  };

  popularMapa(estado, buscarMapaPorId(estado.mapaAtualId));
  return estado;
}

function registrarLog(estado: EstadoCaca, mensagem: string): void {
  if (estado.modoRapido) return;
  estado.logCombate.unshift(mensagem);
  if (estado.logCombate.length > MAX_LINHAS_LOG) {
    estado.logCombate.length = MAX_LINHAS_LOG;
  }
}

function emitirEventoVisual(
  estado: EstadoCaca,
  ev: Omit<EventoVisualCombate, 'id' | 'ticksRestantes'>
): void {
  if (estado.modoRapido) return;
  estado.eventosVisuais.push({
    ...ev,
    id: estado.proximoUid++,
    ticksRestantes: 4,
  });
  if (estado.eventosVisuais.length > 32) {
    estado.eventosVisuais.shift();
  }
}

function distancia(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function posicaoLivreDeMonstros(
  estado: EstadoCaca,
  x: number,
  y: number,
  ignorarUid?: number
): boolean {
  const lista = estado.monstrosNoMapa;
  for (let i = 0; i < lista.length; i += 1) {
    const outro = lista[i];
    if (!outro.vivo || outro.uid === ignorarUid) continue;
    const dx = outro.x - x;
    const dy = outro.y - y;
    if (dx * dx + dy * dy < DISTANCIA_MINIMA_MONSTROS_SQ) {
      return false;
    }
  }
  return true;
}

function sortearPosicaoMapa(estado: EstadoCaca): { x: number; y: number } {
  let melhor = { x: celulaParaPx(Math.floor(GRID_COLS / 2)), y: celulaParaPx(Math.floor(GRID_ROWS / 2)) };
  for (let tentativa = 0; tentativa < 8; tentativa += 1) {
    const rx = rngInteiro(estado.seed, 3, GRID_COLS - 4);
    estado.seed = rx.proximaSeed;
    const ry = rngInteiro(estado.seed, 3, GRID_ROWS - 4);
    estado.seed = ry.proximaSeed;
    const x = celulaParaPx(rx.valor);
    const y = celulaParaPx(ry.valor);
    if (celulaBloqueadaNoMapa(estado.mapaAtualId, rx.valor, ry.valor)) {
      continue;
    }
    melhor = { x, y };
    if (posicaoLivreDeMonstros(estado, x, y)) {
      return melhor;
    }
  }
  return melhor;
}

function criarMonstroNoMapa(
  estado: EstadoCaca,
  mapa: DefinicaoMapa,
  permitirElite: boolean
): MonstroNoMapa {
  const { valor: indice, proximaSeed } = rngInteiro(
    estado.seed,
    0,
    mapa.monstros.length - 1
  );
  estado.seed = proximaSeed;

  const definicao = mapa.monstros[indice];
  const pos = sortearPosicaoMapa(estado);
  const isElite =
    permitirElite &&
    estado.monstrosComunsMortos > 0 &&
    estado.monstrosComunsMortos % 100 === 0;
  const hpMaximo = isElite ? definicao.hpMaximo * 3 : definicao.hpMaximo;

  const tVagar = rngInteiro(estado.seed, 40, 100);
  estado.seed = tVagar.proximaSeed;

  if (isElite) {
    registrarLog(
      estado,
      `[ELITE] Um ${definicao.nome} Elite surgiu no mapa com 3x HP e recompensas!`
    );
  }

  return {
    uid: estado.proximoUid++,
    definicao,
    x: pos.x,
    y: pos.y,
    anteriorX: pos.x,
    anteriorY: pos.y,
    andando: false,
    caminho: [],
    acumuladorMovMs: 0,
    ticksAteVagar: tVagar.valor,
    hpAtual: hpMaximo,
    hpMaximo,
    isElite,
    vivo: true,
    ticksRespawnRestantes: 0,
    acumuladorAtaque: 0,
  };
}

function popularMapa(estado: EstadoCaca, mapa: DefinicaoMapa): void {
  estado.monstrosNoMapa = [];
  estado.lootsNoChao = [];
  estado.alvoMonstroUid = null;
  estado.alvoLootUid = null;
  const cx = celulaParaPx(Math.floor(GRID_COLS / 2));
  const cy = celulaParaPx(Math.floor(GRID_ROWS / 2));
  estado.jogadorX = cx;
  estado.jogadorY = cy;
  estado.jogadorAnteriorX = cx;
  estado.jogadorAnteriorY = cy;
  estado.caminhoJogador = [];

  for (let i = 0; i < QUANTIDADE_MONSTROS_MAPA; i += 1) {
    estado.monstrosNoMapa.push(criarMonstroNoMapa(estado, mapa, false));
  }

  estado.zonasAtivas = (mapa.zonas ?? []).map((z) => ({ ...z }));
  estado.ticksAteRotacaoZona = TICKS_ROTACAO_ZONA_ABENCOADA;
  const rAb = proximoRng(estado.seed);
  estado.seed = rAb.proximaSeed;
  if (rAb.valor < 0.12) {
    const { zona, proximaSeed } = sortearZonaAbencoada(
      estado.seed,
      MAPA_LARGURA,
      MAPA_ALTURA
    );
    estado.seed = proximaSeed;
    estado.zonasAtivas.push(zona);
    spawnarExtrasZonaAbencoada(estado, mapa, zona);
    estado.avisoZonaAbencoadaPendente = mapa.nome;
    registrarLog(estado, `[ZONA] Uma Zona Abençoada surgiu em ${mapa.nome}!`);
  }
}

export function moverJogadorParaCelula(
  estado: EstadoCaca,
  celX: number,
  celY: number
): void {
  let atualX = pxParaCelula(estado.jogadorX, GRID_COLS);
  let atualY = pxParaCelula(estado.jogadorY, GRID_ROWS);
  if (estado.emCidade && celulaBloqueadaNaCidade(atualX, atualY)) {
    let achou = false;
    for (let r = 1; r <= 6 && !achou; r += 1) {
      for (let dy = -r; dy <= r && !achou; dy += 1) {
        for (let dx = -r; dx <= r && !achou; dx += 1) {
          const nx = Math.max(0, Math.min(GRID_COLS - 1, atualX + dx));
          const ny = Math.max(0, Math.min(GRID_ROWS - 1, atualY + dy));
          if (!celulaBloqueadaNaCidade(nx, ny)) {
            atualX = nx;
            atualY = ny;
            estado.jogadorX = celulaParaPx(nx);
            estado.jogadorY = celulaParaPx(ny);
            estado.jogadorAnteriorX = estado.jogadorX;
            estado.jogadorAnteriorY = estado.jogadorY;
            achou = true;
          }
        }
      }
    }
  }
  const bloqueador = estado.emCidade
    ? (cx: number, cy: number) =>
        celulaBloqueadaNaCidade(cx, cy) ||
        celulaBloqueadaNoMapa('cidade-aurora', cx, cy)
    : (cx: number, cy: number) => celulaBloqueadaNoMapa(estado.mapaAtualId, cx, cy);

  estado.caminhoJogador = encontrarCaminhoAStar(
    atualX,
    atualY,
    celX,
    celY,
    GRID_COLS,
    GRID_ROWS,
    1500,
    bloqueador
  );
  estado.sentado = false;
  estado.acaoAtualBot = estado.emCidade
    ? 'Caminhando na cidade'
    : 'Caminhando no mapa';
}

function avancarPassoAStarJogador(
  estado: EstadoCaca,
  destinoPxX: number,
  destinoPxY: number
): void {
  if (estado.modoRapido) {
    estado.jogadorAnteriorX = estado.jogadorX;
    estado.jogadorAnteriorY = estado.jogadorY;
    const dx = destinoPxX - estado.jogadorX;
    const dy = destinoPxY - estado.jogadorY;
    const dist = Math.hypot(dx, dy);
    const passo = (TAMANHO_CELULA * DURACAO_TICK_MS) / 150;
    if (dist <= passo) {
      estado.jogadorX = destinoPxX;
      estado.jogadorY = destinoPxY;
      estado.jogadorAndando = false;
    } else {
      estado.jogadorX += (dx / dist) * passo;
      estado.jogadorY += (dy / dist) * passo;
      estado.jogadorAndando = true;
    }
    return;
  }
  const atualCelX = pxParaCelula(estado.jogadorX, GRID_COLS);
  const atualCelY = pxParaCelula(estado.jogadorY, GRID_ROWS);
  const destCelX = pxParaCelula(destinoPxX, GRID_COLS);
  const destCelY = pxParaCelula(destinoPxY, GRID_ROWS);

  const ultimo = estado.caminhoJogador[estado.caminhoJogador.length - 1];
  if (
    estado.caminhoJogador.length === 0 ||
    !ultimo ||
    ultimo.x !== destCelX ||
    ultimo.y !== destCelY
  ) {
    estado.caminhoJogador = encontrarCaminhoAStar(
      atualCelX,
      atualCelY,
      destCelX,
      destCelY,
      GRID_COLS,
      GRID_ROWS,
      400,
      estado.emCidade
        ? (cx, cy) =>
            celulaBloqueadaNaCidade(cx, cy) ||
            celulaBloqueadaNoMapa('cidade-aurora', cx, cy)
        : (cx, cy) => celulaBloqueadaNoMapa(estado.mapaAtualId, cx, cy)
    );
  }
}

function processarMovimentoJogador(estado: EstadoCaca): void {
  estado.jogadorAnteriorX = estado.jogadorX;
  estado.jogadorAnteriorY = estado.jogadorY;

  if (!estado.caminhoJogador || estado.caminhoJogador.length === 0) {
    estado.jogadorAndando = false;
    estado.acumuladorMovJogadorMs = 0;
    return;
  }

  estado.jogadorAndando = true;
  const velMs = estado.velocidadeJogadorMsPorCelula || 150;
  estado.acumuladorMovJogadorMs += DURACAO_TICK_MS;

  while (
    estado.acumuladorMovJogadorMs >= velMs &&
    estado.caminhoJogador.length > 0
  ) {
    estado.acumuladorMovJogadorMs -= velMs;
    const prox = estado.caminhoJogador.shift()!;
    estado.jogadorX = celulaParaPx(prox.x);
    estado.jogadorY = celulaParaPx(prox.y);
  }

  if (estado.caminhoJogador.length === 0) {
    estado.jogadorAndando = false;
  }
}

export function monstroTemStatus(
  m: MonstroNoMapa,
  tipo: StatusEfeito
): boolean {
  return Boolean(m.statusAtivos?.some((s) => s.tipo === tipo && s.ticksRestantes > 0));
}

function aplicarStatusMonstro(
  estado: EstadoCaca,
  m: MonstroNoMapa,
  tipo: StatusEfeito,
  duracaoTicks: number,
  danoPorSegundo = 0
): void {
  if (!m.statusAtivos) m.statusAtivos = [];
  const existente = m.statusAtivos.find((s) => s.tipo === tipo);
  if (existente) {
    existente.ticksRestantes = Math.max(existente.ticksRestantes, duracaoTicks);
    if (danoPorSegundo > 0) {
      existente.danoPorSegundo = Math.max(existente.danoPorSegundo ?? 0, danoPorSegundo);
    }
  } else {
    m.statusAtivos.push({ tipo, ticksRestantes: duracaoTicks, danoPorSegundo });
    const rotulo =
      tipo === 'veneno'
        ? 'Envenenado!'
        : tipo === 'congelar'
          ? 'Congelado!'
          : tipo === 'atordoar'
            ? 'Atordoado!'
            : 'Sangrando!';
    emitirEventoVisual(estado, {
      tipo: 'dano',
      x: m.x,
      y: m.y - 28,
      texto: rotulo,
      cor:
        tipo === 'veneno'
          ? '#ff94bd'
          : tipo === 'congelar'
            ? '#6fd8f7'
            : tipo === 'atordoar'
              ? '#ffd75e'
              : '#ff6b6b',
    });
  }
}

function calcularMultElemContraMonstro(
  elementoAtaque: Elemento,
  m: MonstroNoMapa
): number {
  const { elemento, nivel } = obterElementoMonstro(m.definicao);
  let mult = multiplicadorElemental(elementoAtaque, elemento, nivel);
  if (elementoAtaque === 'vento' && monstroTemStatus(m, 'congelar')) {
    mult *= 1.35;
  }
  return mult;
}

function tentarAplicarStatusSkill(
  estado: EstadoCaca,
  m: MonstroNoMapa,
  defHab: DefinicaoHabilidade,
  nivel: number,
  danoBase: number
): void {
  const r = proximoRng(estado.seed);
  estado.seed = r.proximaSeed;
  const elem = defHab.elemento;
  if (elem === 'agua' && r.valor < Math.min(0.45, 0.12 + nivel * 0.03)) {
    aplicarStatusMonstro(estado, m, 'congelar', 60);
  } else if (elem === 'terra' && r.valor < Math.min(0.4, 0.12 + nivel * 0.025)) {
    aplicarStatusMonstro(estado, m, 'atordoar', 20);
  } else if (elem === 'veneno' && r.valor < Math.min(0.6, 0.25 + nivel * 0.03)) {
    aplicarStatusMonstro(estado, m, 'veneno', 100, Math.max(4, Math.floor(danoBase * 0.18)));
  } else if (
    elem === 'neutro' &&
    !defHab.usaAtaqueMagico &&
    r.valor < Math.min(0.35, 0.1 + nivel * 0.02)
  ) {
    aplicarStatusMonstro(estado, m, 'sangramento', 80, Math.max(4, Math.floor(danoBase * 0.15)));
  }
}

function atualizarMonstrosVivos(estado: EstadoCaca): void {
  if (estado.modoRapido) return;
  const jogCelX = pxParaCelula(estado.jogadorX, GRID_COLS);
  const jogCelY = pxParaCelula(estado.jogadorY, GRID_ROWS);

  for (const m of estado.monstrosNoMapa) {
    m.anteriorX = m.x;
    m.anteriorY = m.y;

    if (!m.vivo) {
      m.andando = false;
      m.statusAtivos = undefined;
      continue;
    }

    if (m.statusAtivos && m.statusAtivos.length > 0) {
      for (const st of m.statusAtivos) {
        st.ticksRestantes -= 1;
        if (
          (st.tipo === 'veneno' || st.tipo === 'sangramento') &&
          st.ticksRestantes > 0 &&
          st.ticksRestantes % 20 === 0 &&
          (st.danoPorSegundo ?? 0) > 0 &&
          m.hpAtual > 1
        ) {
          const dot = Math.min(m.hpAtual - 1, st.danoPorSegundo ?? 1);
          m.hpAtual -= dot;
          emitirEventoVisual(estado, {
            tipo: 'dano',
            x: m.x,
            y: m.y - 20,
            texto: `${dot}`,
            cor: st.tipo === 'veneno' ? '#ff94bd' : '#ff6b6b',
          });
        }
      }
      m.statusAtivos = m.statusAtivos.filter((st) => st.ticksRestantes > 0);
    }

    if (monstroTemStatus(m, 'atordoar') || monstroTemStatus(m, 'congelar')) {
      m.andando = false;
      continue;
    }

    const mCelX = pxParaCelula(m.x, GRID_COLS);
    const mCelY = pxParaCelula(m.y, GRID_ROWS);
    const distJog = distancia(m.x, m.y, estado.jogadorX, estado.jogadorY);

    // Monstro agressivo persegue quem chega perto (quando jogador está no mapa)
    if (
      !estado.emCidade &&
      m.definicao.agressivo &&
      distJog <= ALCANCE_AGRO &&
      distJog > ALCANCE_ATAQUE
    ) {
      const ultimo = m.caminho[m.caminho.length - 1];
      if (!ultimo || ultimo.x !== jogCelX || ultimo.y !== jogCelY) {
        m.caminho = encontrarCaminhoAStar(
          mCelX,
          mCelY,
          jogCelX,
          jogCelY,
          GRID_COLS,
          GRID_ROWS,
          120,
          (cx, cy) => celulaBloqueadaNoMapa(estado.mapaAtualId, cx, cy)
        );
      }
    } else if (m.caminho.length === 0) {
      // Fora de combate, anda a esmo 1 a 3 células a cada 2 a 5s
      m.ticksAteVagar -= 1;
      if (m.ticksAteVagar <= 0) {
        const proxTimer = rngInteiro(estado.seed, 40, 100);
        estado.seed = proxTimer.proximaSeed;
        m.ticksAteVagar = proxTimer.valor;

        let destX = mCelX;
        let destY = mCelY;
        let achou = false;
        for (let t = 0; t < 2; t += 1) {
          const dx = rngInteiro(estado.seed, -3, 3);
          estado.seed = dx.proximaSeed;
          const dy = rngInteiro(estado.seed, -3, 3);
          estado.seed = dy.proximaSeed;
          const cx = Math.max(1, Math.min(GRID_COLS - 2, mCelX + dx.valor));
          const cy = Math.max(1, Math.min(GRID_ROWS - 2, mCelY + dy.valor));
          if (
            !celulaBloqueadaNoMapa(estado.mapaAtualId, cx, cy) &&
            posicaoLivreDeMonstros(estado, celulaParaPx(cx), celulaParaPx(cy), m.uid)
          ) {
            destX = cx;
            destY = cy;
            achou = true;
            break;
          }
        }
        if (achou && (destX !== mCelX || destY !== mCelY)) {
          m.caminho = encontrarCaminhoAStar(
            mCelX,
            mCelY,
            destX,
            destY,
            GRID_COLS,
            GRID_ROWS,
            60,
            (cx, cy) => celulaBloqueadaNoMapa(estado.mapaAtualId, cx, cy)
          );
        }
      }
    }

    if (m.caminho.length > 0) {
      m.andando = true;
      const velMonstro = m.definicao.velocidadeMsPorCelula ?? 200;
      m.acumuladorMovMs += DURACAO_TICK_MS;
      while (m.acumuladorMovMs >= velMonstro && m.caminho.length > 0) {
        m.acumuladorMovMs -= velMonstro;
        const prox = m.caminho.shift()!;
        m.x = celulaParaPx(prox.x);
        m.y = celulaParaPx(prox.y);
      }
      if (m.caminho.length === 0) {
        m.andando = false;
      }
    } else {
      m.andando = false;
    }
  }
}

export function calcularRiscoMapa(
  personagem: Personagem,
  mapa: DefinicaoMapa
): SeloRisco {
  const stats = calcularEstatisticas(personagem);
  if (personagem.nivelBase < mapa.nivelMinimo) {
    return 'Arriscado';
  }

  let piorGolpesParaMorrer = Infinity;

  for (const m of mapa.monstros) {
    const danoMonstro = Math.max(
      1,
      m.ataque - Math.floor(stats.defesaFisica * 0.75)
    );
    const chanceAcertoMonstro = Math.max(
      0.15,
      Math.min(0.95, 0.75 + (m.nivel * 1.5 - stats.esquiva) * 0.01)
    );
    const danoMedioPorGolpe = danoMonstro * chanceAcertoMonstro;
    const golpesParaMorrer = stats.hpMaximo / Math.max(0.5, danoMedioPorGolpe);
    if (golpesParaMorrer < piorGolpesParaMorrer) {
      piorGolpesParaMorrer = golpesParaMorrer;
    }
  }

  if (piorGolpesParaMorrer >= 12) return 'Seguro';
  if (piorGolpesParaMorrer >= 5) return 'Cuidado';
  return 'Arriscado';
}

export function selecionarMapa(
  personagem: Personagem,
  estado: EstadoCaca,
  mapaId: string,
  cobrarTeleporte = false
): { sucesso: boolean; mensagem: string } {
  const mapa = buscarMapaPorId(mapaId);
  if (personagem.nivelBase < mapa.nivelMinimo) {
    return {
      sucesso: false,
      mensagem: `${mapa.nome} exige Nível Base ${mapa.nivelMinimo}.`,
    };
  }

  if (cobrarTeleporte && estado.mapaAtualId !== mapa.id) {
    const custo = custoTeleporteMapa(mapa.nivelMinimo);
    if (custo > 0) {
      if (personagem.coroas < custo) {
        return {
          sucesso: false,
          mensagem: `Teleporte para ${mapa.nome} custa ${custo} Coroas.`,
        };
      }
      personagem.coroas -= custo;
    }
  }

  estado.mapaAtualId = mapa.id;
  estado.emTorre = false;
  estado.torreResumoAndar = null;
  estado.torrePausaTicks = 0;
  estado.acumuladorAtaqueJogador = 0;
  estado.avisoChefe = null;
  estado.eventoMapa = null;
  popularMapa(estado, mapa);

  if (estado.cacando && !estado.emCidade) {
    registrarLog(estado, `Você avançou para ${mapa.nome}.`);
  }

  return { sucesso: true, mensagem: `Mapa selecionado: ${mapa.nome}.` };
}

function popularOndaTorre(estado: EstadoCaca, andar: number): void {
  const onda = simularOndaTorre(andar);
  const todosMonstros = MAPAS.flatMap((mp) => mp.monstros);
  const idxBase = Math.min(
    todosMonstros.length - 1,
    Math.max(0, Math.floor((andar - 1) / 3))
  );
  const molde = todosMonstros[idxBase] ?? MAPAS[0].monstros[0];

  estado.monstrosNoMapa = [];
  estado.lootsNoChao = [];
  estado.alvoMonstroUid = null;
  estado.alvoLootUid = null;

  const qtd = onda.ehChefe ? 1 : 3;
  const hpPorMonstro = Math.max(20, Math.floor(onda.hpTotal / qtd));
  for (let i = 0; i < qtd; i += 1) {
    const px = onda.ehChefe
      ? MAPA_LARGURA / 2
      : MAPA_LARGURA / 2 + (i - 1) * 56;
    const py = onda.ehChefe ? MAPA_ALTURA / 2 - 48 : MAPA_ALTURA / 2 - 44;
    estado.monstrosNoMapa.push({
      uid: estado.proximoUid++,
      definicao: {
        ...molde,
        id: onda.ehChefe ? MAPAS[Math.min(MAPAS.length - 1, Math.floor(andar / 10))].chefe.id : molde.id,
        nome: onda.ehChefe
          ? onda.nomeOnda
          : `${molde.nome} (Torre ${andar})`,
        nivel: Math.min(99, Math.max(1, andar)),
        hpMaximo: hpPorMonstro,
        ataque: onda.ataqueInimigo,
        defesa: onda.defesaInimiga,
        xpBase: Math.floor(20 * Math.pow(1.06, andar - 1)),
        xpClasse: Math.floor(14 * Math.pow(1.06, andar - 1)),
        coroas: 0,
        tabelaDrops: [],
      },
      x: px,
      y: py,
      anteriorX: px,
      anteriorY: py,
      andando: false,
      caminho: [],
      acumuladorMovMs: 0,
      ticksAteVagar: 30,
      hpAtual: hpPorMonstro,
      hpMaximo: hpPorMonstro,
      isElite: false,
      isChefe: onda.ehChefe,
      vivo: true,
      ticksRespawnRestantes: 0,
      acumuladorAtaque: 0,
    });
  }
}

export function entrarArenaTorre(
  personagem: Personagem,
  estado: EstadoCaca,
  andar: number
): void {
  const stats = calcularEstatisticas(personagem);
  personagem.hp = stats.hpMaximo;
  personagem.sp = stats.spMaximo;
  estado.emCidade = false;
  estado.emTorre = true;
  estado.torreAndar = Math.max(1, andar);
  estado.torreTicksAndar = 0;
  estado.torrePausaTicks = 0;
  estado.torreResumoAndar = null;
  estado.torreDerrota = false;
  estado.cacando = true;
  estado.sentado = false;
  estado.jogadorX = MAPA_LARGURA / 2;
  estado.jogadorY = MAPA_ALTURA / 2 + 48;
  estado.jogadorAnteriorX = estado.jogadorX;
  estado.jogadorAnteriorY = estado.jogadorY;
  estado.caminhoJogador = [];
  estado.avisoChefe = null;
  estado.eventoMapa = null;
  popularOndaTorre(estado, estado.torreAndar);
  registrarLog(estado, `[TORRE] Entrou no Andar ${estado.torreAndar}!`);
}

export function sairArenaTorre(
  personagem: Personagem,
  estado: EstadoCaca,
  torre: EstadoTorre,
  guardarProgresso = true
): void {
  estado.emTorre = false;
  estado.torreResumoAndar = null;
  estado.torrePausaTicks = 0;
  estado.torreTicksAndar = 0;
  torre.emAndamento = guardarProgresso;
  const stats = calcularEstatisticas(personagem);
  personagem.hp = stats.hpMaximo;
  personagem.sp = stats.spMaximo;
  estado.cacando = false;
  estado.emCidade = true;
  estado.sentado = false;
  estado.alvoMonstroUid = null;
  estado.alvoLootUid = null;
  estado.caminhoJogador = [];
  registrarLog(
    estado,
    guardarProgresso
      ? `[TORRE] Progresso salvo no Andar ${torre.andarAtual}.`
      : '[TORRE] Saiu da Torre Infinita.'
  );
}

export function avancarAndarTorreAgora(
  estado: EstadoCaca,
  torre: EstadoTorre
): void {
  if (!estado.emTorre) return;
  estado.torrePausaTicks = 0;
  estado.torreResumoAndar = null;
  estado.torreAndar = Math.max(1, torre.andarAtual);
  estado.torreTicksAndar = 0;
  popularOndaTorre(estado, estado.torreAndar);
  registrarLog(estado, `[TORRE] Iniciando Andar ${estado.torreAndar}!`);
}

function popularSalaMasmorra(
  estado: EstadoCaca,
  masmorraId: string,
  sala: 1 | 2 | 3,
  membrosGrupo: number
): void {
  const def = buscarMasmorraPorId(masmorraId);
  if (!def) return;
  const mapaRef = buscarMapaPorId(def.mapaReferenciaId);
  const escalaHp = 1 + Math.max(0, Math.min(4, membrosGrupo) - 1) * 0.6;
  const moldes = def.monstroIds
    .map((id) => MAPAS.flatMap((mp) => mp.monstros).find((m) => m.id === id))
    .filter((m): m is DefinicaoMonstro => Boolean(m));
  const moldeBase = moldes[0] ?? mapaRef.monstros[0];

  estado.monstrosNoMapa = [];
  estado.lootsNoChao = [];
  estado.alvoMonstroUid = null;
  estado.alvoLootUid = null;

  const qtd = sala === 3 ? 4 : 6;
  for (let i = 0; i < qtd; i += 1) {
    const mDef = moldes[i % Math.max(1, moldes.length)] ?? moldeBase;
    const pos = sortearPosicaoMapa(estado);
    const hp = Math.floor(mDef.hpMaximo * escalaHp);
    estado.monstrosNoMapa.push({
      uid: estado.proximoUid++,
      definicao: { ...mDef, hpMaximo: hp },
      x: pos.x,
      y: pos.y,
      anteriorX: pos.x,
      anteriorY: pos.y,
      andando: false,
      caminho: [],
      acumuladorMovMs: 0,
      ticksAteVagar: 25,
      hpAtual: hp,
      hpMaximo: hp,
      isElite: false,
      vivo: true,
      ticksRespawnRestantes: 0,
      acumuladorAtaque: 0,
    });
  }

  if (sala === 3) {
    const chefeDef =
      MAPAS.map((mp) => mp.chefe).find((c) => c.id === def.chefeId) ??
      mapaRef.chefe;
    const hpChefe = Math.floor(chefeDef.hpMaximo * escalaHp);
    estado.monstrosNoMapa.push({
      uid: estado.proximoUid++,
      definicao: { ...chefeDef, hpMaximo: hpChefe },
      x: MAPA_LARGURA / 2,
      y: MAPA_ALTURA / 2 - 48,
      anteriorX: MAPA_LARGURA / 2,
      anteriorY: MAPA_ALTURA / 2 - 48,
      andando: false,
      caminho: [],
      acumuladorMovMs: 0,
      ticksAteVagar: 30,
      hpAtual: hpChefe,
      hpMaximo: hpChefe,
      isElite: false,
      isChefe: true,
      vivo: true,
      ticksRespawnRestantes: 0,
      acumuladorAtaque: 0,
    });
  }
}

export function entrarMasmorra(
  personagem: Personagem,
  estado: EstadoCaca,
  masmorraId: string,
  membrosGrupo = 1,
  dificuldade: DificuldadeEndgame = 'normal'
): void {
  const def = buscarMasmorraPorId(masmorraId);
  if (!def) return;
  const stats = calcularEstatisticas(personagem);
  personagem.hp = stats.hpMaximo;
  personagem.sp = stats.spMaximo;
  estado.emCidade = false;
  estado.emTorre = false;
  estado.cacando = true;
  estado.sentado = false;
  estado.masmorraAtiva = {
    masmorraId,
    sala: 1,
    ticksRestantes: def.tempoLimiteSeg * 20,
    ticksDecorridos: 0,
    membrosGrupo: Math.min(4, Math.max(1, membrosGrupo)),
    dificuldade,
  };
  estado.jogadorX = MAPA_LARGURA / 2;
  estado.jogadorY = MAPA_ALTURA / 2 + 48;
  estado.jogadorAnteriorX = estado.jogadorX;
  estado.jogadorAnteriorY = estado.jogadorY;
  estado.caminhoJogador = [];
  popularSalaMasmorra(estado, masmorraId, 1, estado.masmorraAtiva.membrosGrupo);
  const cfgDif = CONFIG_DIFICULDADE[dificuldade];
  if (dificuldade !== 'normal') {
    for (const m of estado.monstrosNoMapa) {
      m.hpMaximo = Math.floor(m.hpMaximo * cfgDif.multHp);
      m.hpAtual = m.hpMaximo;
      m.definicao = { ...m.definicao, nivel: m.definicao.nivel + cfgDif.bonusNivel };
    }
  }
  const modsStr =
    dificuldade === 'pesadelo'
      ? ` · Modificadores: ${obterModificadoresPesadeloSemana().map((m) => m.nome).join(', ')}`
      : '';
  registrarLog(estado, `[MASMORRA] Entrou em ${def.nome} [${cfgDif.nome}] (Sala 1/3${modsStr})!`);
}

export function sairMasmorra(
  personagem: Personagem,
  estado: EstadoCaca
): void {
  estado.masmorraAtiva = null;
  const stats = calcularEstatisticas(personagem);
  personagem.hp = stats.hpMaximo;
  personagem.sp = stats.spMaximo;
  estado.cacando = false;
  estado.emCidade = true;
  estado.alvoMonstroUid = null;
  estado.alvoLootUid = null;
  estado.caminhoJogador = [];
}

export function entrarRaide(
  personagem: Personagem,
  estado: EstadoCaca,
  membrosGrupo = 1,
  dificuldade: DificuldadeEndgame = 'normal'
): void {
  const stats = calcularEstatisticas(personagem);
  personagem.hp = stats.hpMaximo;
  personagem.sp = stats.spMaximo;
  estado.emCidade = false;
  estado.emTorre = false;
  estado.masmorraAtiva = null;
  estado.cacando = true;
  estado.sentado = false;
  estado.raideAtiva = {
    raideId: RAIDE_COLOSSO_ECLIPSE.id,
    fase: 1,
    ticksDecorridos: 0,
    membrosGrupo: Math.min(6, Math.max(1, membrosGrupo)),
    dificuldade,
    addsInvocados: false,
    areasPerigo: [],
  };
  estado.monstrosNoMapa = [
    {
      uid: estado.proximoUid++,
      definicao: {
        id: 'chefe-pico',
        nome: RAIDE_COLOSSO_ECLIPSE.nome,
        nivel: 95,
        hpMaximo: RAIDE_COLOSSO_ECLIPSE.hpBase,
        ataque: RAIDE_COLOSSO_ECLIPSE.ataqueBase,
        defesa: RAIDE_COLOSSO_ECLIPSE.defesaBase,
        esquiva: 25,
        xpBase: 50000,
        xpClasse: 35000,
        coroas: 15000,
        tabelaDrops: [],
      },
      x: MAPA_LARGURA / 2,
      y: MAPA_ALTURA / 2 - 48,
      anteriorX: MAPA_LARGURA / 2,
      anteriorY: MAPA_ALTURA / 2 - 48,
      andando: false,
      caminho: [],
      acumuladorMovMs: 0,
      ticksAteVagar: 30,
      hpAtual: RAIDE_COLOSSO_ECLIPSE.hpBase,
      hpMaximo: RAIDE_COLOSSO_ECLIPSE.hpBase,
      isElite: false,
      isChefe: true,
      vivo: true,
      ticksRespawnRestantes: 0,
      acumuladorAtaque: 0,
    },
  ];
  estado.lootsNoChao = [];
  estado.jogadorX = MAPA_LARGURA / 2;
  estado.jogadorY = MAPA_ALTURA / 2 + 52;
  estado.jogadorAnteriorX = estado.jogadorX;
  estado.jogadorAnteriorY = estado.jogadorY;
  estado.caminhoJogador = [];
  registrarLog(estado, `[RAIDE] ${RAIDE_COLOSSO_ECLIPSE.nome} despertou! Fase 1/3.`);
}

export function sairRaide(
  personagem: Personagem,
  estado: EstadoCaca
): void {
  estado.raideAtiva = null;
  const stats = calcularEstatisticas(personagem);
  personagem.hp = stats.hpMaximo;
  personagem.sp = stats.spMaximo;
  estado.cacando = false;
  estado.emCidade = true;
  estado.alvoMonstroUid = null;
  estado.caminhoJogador = [];
}

export function definirBotLigado(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot,
  ligar: boolean,
  analise?: EstadoAnalise,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  if (ligar && estado.ticksRecuperacaoRestantes > 0) {
    configBot.ligado = false;
    return {
      sucesso: false,
      mensagem: 'Aguarde a recuperação na cidade antes de iniciar o bot.',
    };
  }

  if (!ligar) {
    configBot.ligado = false;
    estado.cacando = false;
    estado.emCidade = true;
    estado.sentado = false;
    estado.alvoMonstroUid = null;
    estado.alvoLootUid = null;
    estado.caminhoJogador = [];
    estado.acumuladorAtaqueJogador = 0;
    estado.acaoAtualBot = 'Controle manual (na cidade)';
    if (analise) {
      encerrarSessaoAnalise(analise, agoraMs);
    }
    registrarLog(estado, 'Bot desligado. Você retornou à cidade.');
    return { sucesso: true, mensagem: 'Bot desligado.' };
  }

  const mapa = buscarMapaPorId(estado.mapaAtualId);
  if (personagem.nivelBase < mapa.nivelMinimo) {
    configBot.ligado = false;
    return {
      sucesso: false,
      mensagem: `Nível insuficiente para ${mapa.nome} (Nv. ${mapa.nivelMinimo}).`,
    };
  }

  configBot.ligado = true;
  estado.cacando = true;
  estado.emCidade = false;
  estado.sentado = false;
  estado.ticksReabastecendoCidade = 0;
  if (estado.monstrosNoMapa.length === 0) {
    popularMapa(estado, mapa);
  }
  if (analise) {
    iniciarNovaSessaoAnalise(analise, mapa.nome, agoraMs);
  }
  estado.acaoAtualBot = `Caçando em ${mapa.nome}`;
  registrarLog(estado, `Bot iniciado em ${mapa.nome}!`);
  return { sucesso: true, mensagem: 'Bot iniciado.' };
}

function escolherFxSkill(defHab: DefinicaoHabilidade): TipoFxNinja {
  if (
    defHab.id === 'explosao-de-aco' ||
    defHab.id === 'armadilha-explosiva' ||
    (defHab.tipo === 'area' && defHab.elemento === 'fogo')
  ) {
    return 'explosion';
  }
  if (defHab.elemento === 'fogo') return 'flam';
  if (defHab.elemento === 'agua') return 'ice';
  if (defHab.elemento === 'terra') return 'rockSpike';
  if (defHab.elemento === 'vento') return 'thunder';
  if (defHab.elemento === 'veneno') return 'plant';
  if (defHab.tipo === 'area') return 'explosion';
  return 'magic';
}

export function usarHabilidadeAtalho(
  personagem: Personagem,
  estado: EstadoCaca,
  habId: string
): { sucesso: boolean; mensagem: string } {
  if (estado.emCidade || estado.ticksRecuperacaoRestantes > 0) {
    return { sucesso: false, mensagem: 'Não é possível usar habilidades agora.' };
  }
  const nivel = personagem.habilidadesAprendidas?.[habId] ?? 0;
  if (nivel <= 0) {
    return { sucesso: false, mensagem: 'Habilidade não aprendida.' };
  }
  const defHab = buscarHabilidadeClasse(personagem.classe, habId);
  if (!defHab || defHab.tipo === 'passiva') {
    return { sucesso: false, mensagem: 'Habilidade passiva não pode ser ativada.' };
  }
  if ((estado.recargaHabilidades[habId] ?? 0) > 0) {
    return { sucesso: false, mensagem: 'Habilidade em recarga.' };
  }
  if (personagem.sp < defHab.custoSp) {
    return { sucesso: false, mensagem: 'SP insuficiente.' };
  }

  const stats = calcularEstatisticas(personagem);
  if (defHab.curaHpBase) {
    personagem.sp -= defHab.custoSp;
    estado.recargaHabilidades[habId] = defHab.recargaTicks;
    const cura = defHab.curaHpBase + (nivel - 1) * 20;
    personagem.hp = Math.min(stats.hpMaximo, personagem.hp + cura);
    emitirEventoVisual(estado, {
      tipo: 'cura',
      x: estado.jogadorX,
      y: estado.jogadorY - 22,
      texto: `+${cura}`,
      habilidadeNome: `${defHab.nome}!`,
      skillId: habId,
    });
    registrarLog(estado, `${defHab.nome} recuperou ${cura} HP.`);
    return { sucesso: true, mensagem: `${defHab.nome} usada.` };
  }

  let alvo = estado.monstrosNoMapa.find(
    (m) => m.uid === estado.alvoMonstroUid && m.vivo
  );
  if (!alvo) {
    alvo = estado.monstrosNoMapa
      .filter((m) => m.vivo)
      .sort(
        (a, b) =>
          distancia(estado.jogadorX, estado.jogadorY, a.x, a.y) -
          distancia(estado.jogadorX, estado.jogadorY, b.x, b.y)
      )[0];
    if (alvo) estado.alvoMonstroUid = alvo.uid;
  }

  if (!alvo && defHab.tipo !== 'buff') {
    return { sucesso: false, mensagem: 'Nenhum alvo no mapa.' };
  }

  personagem.sp -= defHab.custoSp;
  estado.recargaHabilidades[habId] = defHab.recargaTicks;

  if (!alvo || defHab.tipo === 'buff') {
    emitirEventoVisual(estado, {
      tipo: 'skill',
      x: estado.jogadorX,
      y: estado.jogadorY - 20,
      texto: defHab.nome,
      cor: COR_ELEMENTO[defHab.elemento],
      habilidadeNome: `${defHab.nome}!`,
      skillId: habId,
    });
    registrarLog(estado, `Ativou ${defHab.nome}!`);
    return { sucesso: true, mensagem: `${defHab.nome} ativada.` };
  }

  const baseAtk = defHab.usaAtaqueMagico
    ? stats.ataqueMagico
    : stats.ataqueFisico;
  const mult = defHab.multiplicadorDano + (nivel - 1) * 0.12;
  const multElem = calcularMultElemContraMonstro(defHab.elemento, alvo);
  const danoSkill = Math.max(
    1,
    Math.floor((baseAtk * mult - alvo.definicao.defesa * 0.5) * multElem)
  );
  alvo.hpAtual = Math.max(0, alvo.hpAtual - danoSkill);
  tentarAplicarStatusSkill(estado, alvo, defHab, nivel, danoSkill);
  estado.ultimoAtaqueTick = estado.tickAtual;
  estado.ultimoAlvoX = alvo.x;
  estado.ultimoAlvoY = alvo.y;

  const fxTipo = escolherFxSkill(defHab);
  const vantagemElem =
    multElem >= 1.25 ? 'fraco' : multElem <= 0.75 ? 'resiste' : undefined;
  emitirEventoVisual(estado, {
    tipo: 'skill',
    x: alvo.x,
    y: alvo.y - 18,
    texto: `${danoSkill}`,
    cor: COR_ELEMENTO[defHab.elemento],
    vantagemElem,
    habilidadeNome: `${defHab.nome}!`,
    skillId: habId,
    fxTipo,
    atacanteX: estado.jogadorX,
    atacanteY: estado.jogadorY,
    alvoX: alvo.x,
    alvoY: alvo.y,
    alvoUid: alvo.uid,
    duracaoGolpeMs: 360,
    atrasoMs: 180,
  });

  if (defHab.tipo === 'area') {
    for (const m of estado.monstrosNoMapa) {
      if (!m.vivo || m.uid === alvo.uid) continue;
      if (distancia(alvo.x, alvo.y, m.x, m.y) <= 56) {
        m.hpAtual = Math.max(0, m.hpAtual - danoSkill);
        emitirEventoVisual(estado, {
          tipo: 'dano',
          x: m.x,
          y: m.y - 18,
          texto: `${danoSkill}`,
          cor: COR_ELEMENTO[defHab.elemento],
          fxTipo,
        });
      }
    }
  }
  registrarLog(
    estado,
    `${defHab.nome} causou ${danoSkill} em ${alvo.definicao.nome}!`
  );
  return { sucesso: true, mensagem: `${defHab.nome} usada.` };
}

export function usarIscaNoAlvoAtual(
  personagem: Personagem,
  estado: EstadoCaca
): { sucesso: boolean; mensagem: string } {
  const alvo = estado.monstrosNoMapa.find(
    (m) => m.vivo && m.uid === estado.alvoMonstroUid
  );
  if (!alvo) {
    return { sucesso: false, mensagem: 'Nenhum monstro selecionado.' };
  }
  const res = tentarCapturarMascote(
    personagem,
    alvo.definicao.id,
    alvo.hpAtual,
    alvo.hpMaximo,
    estado.seed
  );
  estado.seed = res.proximaSeed;
  if (res.sucesso) {
    registrarLog(estado, `[Mascote] ${res.mensagem}`);
  }
  return { sucesso: res.capturado, mensagem: res.mensagem };
}

export function alternarCaca(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot,
  analise?: EstadoAnalise,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  return definirBotLigado(
    personagem,
    estado,
    configBot,
    !estado.cacando,
    analise,
    agoraMs
  );
}

function contarPocoesHp(personagem: Personagem): number {
  return (
    contarItemPorId(personagem, 'pocao-hp-menor') +
    contarItemPorId(personagem, 'pocao-hp-media') +
    contarItemPorId(personagem, 'frasco-verde')
  );
}

function contarPocoesSp(personagem: Personagem): number {
  return contarItemPorId(personagem, 'pocao-sp-menor');
}

function processarMortePersonagem(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot
): void {
  configBot.ligado = false;
  estado.cacando = false;
  estado.emCidade = true;
  estado.sentado = false;
  estado.alvoMonstroUid = null;
  estado.alvoLootUid = null;
  estado.caminhoJogador = [];
  estado.acumuladorAtaqueJogador = 0;
  estado.ticksRecuperacaoRestantes = TICKS_RECUPERACAO_MORTE;
  estado.acaoAtualBot = 'Recuperando na cidade após derrota';
  personagem.hp = 1;

  for (const eq of Object.values(personagem.equipamentos)) {
    if (eq) {
      eq.durabilidade = Math.max(0, (eq.durabilidade ?? 100) - 10);
    }
  }

  if (
    personagem.classe === 'aprendiz' ||
    personagem.classe === 'aprendiz-celeste'
  ) {
    registrarLog(
      estado,
      'Você caiu em combate e voltou à cidade. Aprendiz não perde XP!'
    );
    return;
  }

  const perda = Math.floor(personagem.xpBaseProximo * 0.01);
  personagem.xpBase = Math.max(0, personagem.xpBase - perda);
  registrarLog(
    estado,
    `Você caiu em combate, voltou à cidade e perdeu ${perda} XP (1%).`
  );
}

function executarReabastecimentoCidade(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot
): void {
  const venda = venderTodosMateriais(personagem);

  const faltaHp = Math.max(
    0,
    configBot.cidade.reabastecerPocoesHp - contarPocoesHp(personagem)
  );
  let compradasHp = 0;
  for (let i = 0; i < faltaHp; i += 1) {
    if (!comprarItemLoja(personagem, 'pocao-hp-menor', 1).sucesso) break;
    compradasHp += 1;
  }

  const faltaSp = Math.max(
    0,
    configBot.cidade.reabastecerPocoesSp - contarPocoesSp(personagem)
  );
  let compradasSp = 0;
  for (let i = 0; i < faltaSp; i += 1) {
    if (!comprarItemLoja(personagem, 'pocao-sp-menor', 1).sucesso) break;
    compradasSp += 1;
  }

  estado.pocoesHp = contarPocoesHp(personagem);
  estado.pocoesSp = contarPocoesSp(personagem);
  estado.pesoAtual = calcularPesoAtual(personagem);
  estado.pesoMaximo = calcularPesoMaximo(personagem);

  registrarLog(
    estado,
    `Cidade: vendeu ${venda.quantidade} materiais (+${venda.coroas} Coroas) e comprou ${compradasHp} HP / ${compradasSp} SP.`
  );
}

function atualizarRespawnsMapa(estado: EstadoCaca, mapa: DefinicaoMapa): void {
  for (let i = estado.monstrosNoMapa.length - 1; i >= 0; i -= 1) {
    const m = estado.monstrosNoMapa[i];
    if (m.isChefe) {
      if (!m.vivo) {
        estado.monstrosNoMapa.splice(i, 1);
        continue;
      }
      if (m.ticksRestantesDespawn !== undefined) {
        m.ticksRestantesDespawn -= 1;
        if (m.ticksRestantesDespawn <= 0) {
          estado.monstrosNoMapa.splice(i, 1);
          estado.avisoChefe = null;
          if (estado.alvoMonstroUid === m.uid) {
            estado.alvoMonstroUid = null;
          }
          registrarLog(estado, `${m.definicao.nome} desapareceu após 5 minutos.`);
        }
      }
      continue;
    }
    if (!m.vivo) {
      m.ticksRespawnRestantes -= 1;
      if (m.ticksRespawnRestantes <= 0) {
        estado.monstrosNoMapa[i] = criarMonstroNoMapa(estado, mapa, true);
      }
    }
  }
}

function aplicarSobrevivenciaESuporte(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot,
  hpMax: number,
  spMax: number
): void {
  const hpPct = (personagem.hp / hpMax) * 100;
  const spPct = (personagem.sp / spMax) * 100;

  if (hpPct <= configBot.sobrevivencia.pocaoHpPercent) {
    const pocaoHp = personagem.mochila.find(
      (i) =>
        i.itemId === 'pocao-hp-menor' ||
        i.itemId === 'pocao-hp-media' ||
        i.itemId === 'pocao-hp-grande' ||
        i.itemId === 'frasco-verde'
    );
    if (pocaoHp && usarConsumivel(personagem, pocaoHp.uid).sucesso) {
      estado.contadoresSessao.pocoesHpUsadas += 1;
      emitirEventoVisual(estado, {
        tipo: 'cura',
        x: estado.jogadorX,
        y: estado.jogadorY - 22,
        texto: '+HP',
      });
      registrarLog(estado, `Bot usou ${pocaoHp.nome}.`);
    }
  }

  if (spPct <= configBot.sobrevivencia.pocaoSpPercent) {
    const pocaoSp = personagem.mochila.find(
      (i) => i.itemId === 'pocao-sp-menor'
    );
    if (pocaoSp && usarConsumivel(personagem, pocaoSp.uid).sucesso) {
      estado.contadoresSessao.pocoesSpUsadas += 1;
      registrarLog(estado, `Bot usou ${pocaoSp.nome}.`);
    }
  }

  for (const regra of configBot.suporte.fila) {
    if (!regra.ativo) continue;
    if (
      regra.tipo === 'cura' &&
      (personagem.hp / hpMax) * 100 <= regra.hpAbaixoPercent
    ) {
      if (personagem.sp >= 4) {
        personagem.sp -= 4;
        const cura = Math.max(12, Math.floor(hpMax * 0.15));
        personagem.hp = Math.min(hpMax, personagem.hp + cura);
        emitirEventoVisual(estado, {
          tipo: 'cura',
          x: estado.jogadorX,
          y: estado.jogadorY - 22,
          texto: `+${cura}`,
        });
      }
    }
  }
}

function coletarLoot(
  personagem: Personagem,
  estado: EstadoCaca,
  loot: LootNoChao,
  analise?: EstadoAnalise,
  agoraMs = Date.now()
): void {
  const add = adicionarItemMochila(personagem, loot.itemId, 1);
  if (add.sucesso) {
    const atual = estado.itensColetados[loot.itemId];
    if (atual) {
      atual.quantidade += 1;
    } else {
      estado.itensColetados[loot.itemId] = {
        itemId: loot.itemId,
        nome: loot.nome,
        quantidade: 1,
      };
    }
    estado.contadoresSessao.itensColetados += 1;
    if (analise) {
      registrarEventoAnalise(analise, agoraMs, 0, 0, 0, 1);
    }
    emitirEventoVisual(estado, {
      tipo: 'coleta',
      x: loot.x,
      y: loot.y,
      alvoX: estado.jogadorX,
      alvoY: estado.jogadorY,
      texto: loot.nome,
      raridade: loot.raridade,
    });
    registrarLog(estado, `Coletou ${loot.nome} do chão.`);
  } else {
    registrarLog(estado, `Não coube na mochila: ${loot.nome}.`);
  }

  estado.lootsNoChao = estado.lootsNoChao.filter((l) => l.uid !== loot.uid);
  estado.alvoLootUid = null;
}

function spawnarExtrasZonaAbencoada(
  estado: EstadoCaca,
  mapa: DefinicaoMapa,
  zona: ZonaBonusMapa
): void {
  const qtdExtra = 4;
  for (let i = 0; i < qtdExtra; i += 1) {
    const m = criarMonstroNoMapa(estado, mapa, false);
    const rx = rngInteiro(
      estado.seed,
      Math.max(24, Math.floor(zona.x + 16)),
      Math.min(MAPA_LARGURA - 24, Math.floor(zona.x + zona.w - 16))
    );
    const ry = rngInteiro(
      rx.proximaSeed,
      Math.max(24, Math.floor(zona.y + 16)),
      Math.min(MAPA_ALTURA - 24, Math.floor(zona.y + zona.h - 16))
    );
    estado.seed = ry.proximaSeed;
    m.x = rx.valor;
    m.y = ry.valor;
    m.anteriorX = rx.valor;
    m.anteriorY = ry.valor;
    m.isZonaAbencoadaExtra = true;
    estado.monstrosNoMapa.push(m);
  }
}

function atualizarZonasMapa(estado: EstadoCaca, mapa: DefinicaoMapa): void {
  if (!estado.zonasAtivas) {
    estado.zonasAtivas = (mapa.zonas ?? []).map((z) => ({ ...z }));
  }
  if (typeof estado.ticksAteRotacaoZona !== 'number') {
    estado.ticksAteRotacaoZona = TICKS_ROTACAO_ZONA_ABENCOADA;
  }

  let abencoadaExpirou = false;
  estado.zonasAtivas = estado.zonasAtivas.filter((z) => {
    if (typeof z.ticksRestantes !== 'number') return true;
    z.ticksRestantes -= 1;
    if (z.ticksRestantes <= 0) {
      if (z.tipo === 'zona_abencoada') abencoadaExpirou = true;
      return false;
    }
    return true;
  });
  if (abencoadaExpirou) {
    estado.monstrosNoMapa = estado.monstrosNoMapa.filter(
      (m) => !m.isZonaAbencoadaExtra
    );
  }

  if (estado.emCidade) return;
  estado.ticksAteRotacaoZona -= 1;
  if (estado.ticksAteRotacaoZona > 0) return;

  estado.ticksAteRotacaoZona = TICKS_ROTACAO_ZONA_ABENCOADA;
  estado.zonasAtivas = estado.zonasAtivas.filter(
    (z) => z.tipo !== 'zona_abencoada'
  );
  estado.monstrosNoMapa = estado.monstrosNoMapa.filter(
    (m) => !m.isZonaAbencoadaExtra
  );

  const r = proximoRng(estado.seed);
  estado.seed = r.proximaSeed;
  if (r.valor < 0.25) {
    const { zona, proximaSeed } = sortearZonaAbencoada(
      estado.seed,
      MAPA_LARGURA,
      MAPA_ALTURA
    );
    estado.seed = proximaSeed;
    estado.zonasAtivas.push(zona);
    spawnarExtrasZonaAbencoada(estado, mapa, zona);
    estado.avisoZonaAbencoadaPendente = mapa.nome;
    registrarLog(
      estado,
      `[ZONA] Uma Zona Abençoada surgiu em ${mapa.nome}! (+100% XP e Coroas, 3x monstros)`
    );
  }
}

function atualizarEventoMapa(estado: EstadoCaca, mapa: DefinicaoMapa): void {
  if (estado.eventoMapa) {
    estado.eventoMapa.ticksRestantes -= 1;
    if (estado.eventoMapa.ticksRestantes <= 0) {
      registrarLog(estado, `[EVENTO] ${estado.eventoMapa.nome} terminou.`);
      estado.eventoMapa = null;
      estado.monstrosNoMapa = estado.monstrosNoMapa.filter((m) => !m.isEventoTemp);
      if (estado.zonasAtivas) {
        estado.zonasAtivas = estado.zonasAtivas.filter((z) => !z.temporaria);
      }
      const rProx = rngInteiro(estado.seed, 36000, 72000);
      estado.seed = rProx.proximaSeed;
      estado.ticksAteEventoMapa = rProx.valor;
    }
    return;
  }

  if (typeof estado.ticksAteEventoMapa !== 'number') {
    const rInit = rngInteiro(estado.seed, 36000, 72000);
    estado.seed = rInit.proximaSeed;
    estado.ticksAteEventoMapa = rInit.valor;
  }
  estado.ticksAteEventoMapa -= 1;
  if (estado.ticksAteEventoMapa > 0 || estado.emCidade) return;

  const tipos: TipoEventoMapa[] = [
    'horda',
    'hora_dourada',
    'monstro_dourado',
    'invasao',
  ];
  const rTipo = rngInteiro(estado.seed, 0, tipos.length - 1);
  estado.seed = rTipo.proximaSeed;
  const tipo = tipos[rTipo.valor];

  if (tipo === 'horda') {
    estado.eventoMapa = {
      tipo,
      nome: 'Horda',
      descricao: 'O dobro de monstros e +50% XP por 5 min!',
      ticksRestantes: 6000,
    };
    for (let i = 0; i < 6; i += 1) {
      const m = criarMonstroNoMapa(estado, mapa, false);
      m.isEventoTemp = true;
      estado.monstrosNoMapa.push(m);
    }
    const rx = rngInteiro(estado.seed, 80, MAPA_LARGURA - 280);
    const ry = rngInteiro(rx.proximaSeed, 80, MAPA_ALTURA - 230);
    estado.seed = ry.proximaSeed;
    estado.zonasAtivas = [
      ...(estado.zonasAtivas ?? []),
      criarDefinicaoZona('evento-horda', 'campo_fertil', rx.valor, ry.valor, 192, 144, 6000, true),
    ];
  } else if (tipo === 'hora_dourada') {
    estado.eventoMapa = {
      tipo,
      nome: 'Hora Dourada',
      descricao: '+100% Coroas por 5 min!',
      ticksRestantes: 6000,
    };
    const rx = rngInteiro(estado.seed, 80, MAPA_LARGURA - 280);
    const ry = rngInteiro(rx.proximaSeed, 80, MAPA_ALTURA - 230);
    estado.seed = ry.proximaSeed;
    estado.zonasAtivas = [
      ...(estado.zonasAtivas ?? []),
      criarDefinicaoZona('evento-ouro', 'veio_dourado', rx.valor, ry.valor, 192, 144, 6000, true),
    ];
  } else if (tipo === 'monstro_dourado') {
    const base = mapa.monstros[mapa.monstros.length - 1] ?? mapa.monstros[0];
    const m = criarMonstroNoMapa(estado, mapa, false);
    m.definicao = {
      ...base,
      nome: `${base.nome} Dourado`,
      hpMaximo: base.hpMaximo * 4,
      xpBase: base.xpBase * 3,
      xpClasse: base.xpClasse * 3,
      coroas: base.coroas * 5,
    };
    m.hpAtual = m.definicao.hpMaximo;
    m.hpMaximo = m.definicao.hpMaximo;
    m.isElite = true;
    m.isDourado = true;
    m.isEventoTemp = true;
    estado.monstrosNoMapa.push(m);
    estado.eventoMapa = {
      tipo,
      nome: 'Monstro Dourado',
      descricao: `${m.definicao.nome} surgiu com muito drop e Coroas!`,
      ticksRestantes: 6000,
    };
  } else {
    const outros = MAPAS.filter((mp) => mp.id !== mapa.id);
    const rMapa = rngInteiro(estado.seed, 0, Math.max(0, outros.length - 1));
    estado.seed = rMapa.proximaSeed;
    const invasor = outros[rMapa.valor] ?? mapa;
    for (let i = 0; i < 4; i += 1) {
      const m = criarMonstroNoMapa(estado, invasor, false);
      m.isEventoTemp = true;
      estado.monstrosNoMapa.push(m);
    }
    estado.eventoMapa = {
      tipo,
      nome: 'Invasão',
      descricao: `Criaturas de ${invasor.nome} invadiram o mapa!`,
      ticksRestantes: 6000,
    };
  }
  registrarLog(
    estado,
    `[EVENTO] ${estado.eventoMapa.nome}: ${estado.eventoMapa.descricao}`
  );
  emitirEventoVisual(estado, {
    tipo: 'evento_inicio',
    x: estado.jogadorX,
    y: estado.jogadorY,
    texto: `${estado.eventoMapa.nome}: ${estado.eventoMapa.descricao}`,
  });
}

function finalizarMorteMonstro(
  personagem: Personagem,
  estado: EstadoCaca,
  mapa: DefinicaoMapa,
  alvo: MonstroNoMapa,
  analise?: EstadoAnalise,
  agoraMs = Date.now(),
  diarioAbates?: Record<string, number>,
  isVip = false,
  quadroContratos?: EstadoQuadroContratos
): void {
  if (!alvo.vivo) return;
  alvo.vivo = false;
  alvo.ticksRespawnRestantes = TICKS_RESPAWN_MONSTRO;
  if (estado.alvoMonstroUid === alvo.uid) {
    estado.alvoMonstroUid = null;
  }

  emitirEventoVisual(estado, {
    tipo: 'morte_monstro',
    x: alvo.x,
    y: alvo.y,
    texto: '',
    alvoUid: alvo.uid,
    spriteId: alvo.definicao.sprite ?? alvo.definicao.id,
  });

  const mult = alvo.isElite ? 3 : 1;
  const zonaDoAlvo =
    !estado.emTorre && !estado.masmorraAtiva && !estado.raideAtiva
      ? obterZonaNoPonto(estado.zonasAtivas, alvo.x, alvo.y)
      : null;
  const nivelEfetivoAlvo = zonaDoAlvo
    ? alvo.definicao.nivel + zonaDoAlvo.bonusNivel
    : alvo.definicao.nivel;
  const multNivel = multiplicadorDiferencaNivel(
    nivelEfetivoAlvo,
    personagem.nivelBase
  );
  const bonusDiario = calcularBonusDiario(diarioAbates ?? {});
  const bonusVipXp = isVip ? 30 : 0;
  const buffXpAtivo = (personagem.buffsTemporarios?.xpAteMs ?? 0) > agoraMs;
  const multPergaminhoXp = buffXpAtivo ? 1.5 : 1;
  const bonusRunas = somarBonusRunasEquipamentos(personagem);
  const multAlmas =
    1 +
    (bonusXpAlmasPercent(personagem.almasEstelares ?? 0) +
      bonusDiario.bonusXpPercent +
      (personagem.bonusConquistaXpPercent ?? 0) +
      bonusRunas.bonusXpPercent +
      bonusVipXp) /
      100;
  const multEventoXp = estado.eventoMapa?.tipo === 'horda' ? 1.5 : 1;
  const multGrupoXp = 1 + (estado.bonusGrupoXpPercent ?? 0) / 100;
  const multEventoCoroas = estado.eventoMapa?.tipo === 'hora_dourada' ? 2 : 1;
  const multZonaXp = 1 + (zonaDoAlvo?.bonusXp ?? 0);
  const multZonaCoroas = 1 + (zonaDoAlvo?.bonusCoroas ?? 0);
  const ratesMundo = obterRatesAtuais(agoraMs);
  const xpBaseGanho = Math.floor(
    alvo.definicao.xpBase * mult * multAlmas * multNivel * multPergaminhoXp * multEventoXp * multGrupoXp * multZonaXp * ratesMundo.xpMult
  );
  const xpClasseGanho = Math.floor(
    alvo.definicao.xpClasse * mult * multAlmas * multNivel * multPergaminhoXp * multEventoXp * multGrupoXp * multZonaXp * ratesMundo.xpMult
  );
  const coroasGanhas = Math.floor(
    alvo.definicao.coroas * mult * multEventoCoroas * multZonaCoroas * ratesMundo.coroasMult
  );

  const subiuBase = ganharXpBase(personagem, xpBaseGanho);
  const subiuClasse = ganharXpClasse(personagem, xpClasseGanho);
  personagem.coroas += coroasGanhas;
  estado.totalAbates += 1;
  estado.contadoresSessao.abates += 1;
  if (diarioAbates) {
    registrarAbateDiario(diarioAbates, alvo.definicao.id);
  }
  registrarAbateContrato(quadroContratos, alvo.definicao.id);
  registrarAbateProvaClasse(personagem, alvo.definicao.id);

  if (analise) {
    registrarEventoAnalise(
      analise,
      agoraMs,
      xpBaseGanho,
      xpClasseGanho,
      1,
      0
    );
  }

  if (!estado.emTorre && alvo.isChefe) {
    estado.avisoChefe = null;
    estado.chefesDerrotados = estado.chefesDerrotados ?? {};
    estado.chefesDerrotados[mapa.id] = (estado.chefesDerrotados[mapa.id] ?? 0) + 1;
  } else if (!estado.emTorre) {
    if (!alvo.isElite) {
      estado.monstrosComunsMortos += 1;
    }
    estado.abatesPorMapa = estado.abatesPorMapa ?? {};
    const abatesMapa = (estado.abatesPorMapa[mapa.id] ?? 0) + 1;
    estado.abatesPorMapa[mapa.id] = abatesMapa;
    const jaTemChefeVivo = estado.monstrosNoMapa.some((m) => m.vivo && m.isChefe);
    if (abatesMapa % 300 === 0 && !jaTemChefeVivo) {
      const posChefe = sortearPosicaoMapa(estado);
      estado.monstrosNoMapa.push({
        uid: estado.proximoUid++,
        definicao: mapa.chefe,
        x: posChefe.x,
        y: posChefe.y,
        anteriorX: posChefe.x,
        anteriorY: posChefe.y,
        andando: false,
        caminho: [],
        acumuladorMovMs: 0,
        ticksAteVagar: 50,
        hpAtual: mapa.chefe.hpMaximo,
        hpMaximo: mapa.chefe.hpMaximo,
        isElite: false,
        isChefe: true,
        ticksRestantesDespawn: 6000,
        vivo: true,
        ticksRespawnRestantes: 0,
        acumuladorAtaque: 0,
      });
      estado.avisoChefe = `O chefe ${mapa.chefe.nome} apareceu!`;
      registrarLog(estado, `[CHEFE] ${estado.avisoChefe}`);
      emitirEventoVisual(estado, {
        tipo: 'chefe_spawn',
        x: posChefe.x,
        y: posChefe.y,
        texto: mapa.chefe.nome,
      });
    }
  }

  const multDropVip = isVip ? 1.2 : 1;
  const multDourado = alvo.isDourado ? 3 : 1;
  const multSorteDrop =
    1 + atributosEfetivos(personagem).atributos.sorte / 200;
  for (const drop of alvo.definicao.tabelaDrops) {
    const chance =
      drop.chancePercent >= 100
        ? 100
        : Math.min(
            90,
            drop.chancePercent *
              multNivel *
              multSorteDrop *
              multDropVip *
              mult *
              multDourado
          );
    const rDrop = proximoRng(estado.seed);
    estado.seed = rDrop.proximaSeed;
    if (rDrop.valor * 100 < chance) {
      const celX = pxParaCelula(alvo.x, GRID_COLS);
      const celY = pxParaCelula(alvo.y, GRID_ROWS);
      const ox = rngInteiro(estado.seed, -1, 1);
      estado.seed = ox.proximaSeed;
      const oy = rngInteiro(estado.seed, -1, 1);
      estado.seed = oy.proximaSeed;
      const destCelX = Math.max(1, Math.min(GRID_COLS - 2, celX + ox.valor));
      const destCelY = Math.max(1, Math.min(GRID_ROWS - 2, celY + oy.valor));
      const defDrop = buscarDefinicaoItem(drop.itemId);
      const rar: RaridadeItem = defDrop?.raridade ?? 'comum';
      estado.lootsNoChao.push({
        uid: estado.proximoUid++,
        itemId: drop.itemId,
        nome: drop.nome,
        raridade: rar,
        x: celulaParaPx(destCelX),
        y: celulaParaPx(destCelY),
        origemX: alvo.x,
        origemY: alvo.y,
        criadoTick: estado.tickAtual,
      });
      if (rar === 'raro' || rar === 'epico' || rar === 'lendario') {
        emitirEventoVisual(estado, {
          tipo: 'loot',
          x: celulaParaPx(destCelX),
          y: celulaParaPx(destCelY),
          texto: drop.nome,
          cor: rar === 'epico' ? '#b57cf0' : '#ffd75e',
        });
        registrarLog(
          estado,
          `[DROP ${rar.toUpperCase()}!] ${drop.nome} caiu no chão!`
        );
      }
    }
  }

  const chaveMapa = chaveMasmorraParaMapa(mapa.id);
  if (chaveMapa && !estado.masmorraAtiva && !estado.emTorre) {
    const rChave = proximoRng(estado.seed);
    estado.seed = rChave.proximaSeed;
    if (rChave.valor * 100 < 1) {
      adicionarItemMochila(personagem, chaveMapa, 1);
      registrarLog(estado, `[MASMORRA] Dropou uma Chave de Masmorra!`);
    }
  }

  const cartaMonstro = buscarCartaPorMonstroId(alvo.definicao.id);
  if (cartaMonstro) {
    personagem.abatesSemCarta = personagem.abatesSemCarta ?? {};
    const semCarta = personagem.abatesSemCarta[alvo.definicao.id] ?? 0;
    const multPity = Math.min(8, 2 ** Math.floor(semCarta / 2500));
    const buffCartaAtivo =
      (personagem.buffsTemporarios?.cartaAteMs ?? 0) > agoraMs;
    const multPergaminhoCarta = buffCartaAtivo ? 2 : 1;
    const chanceCarta =
      cartaMonstro.chanceDropPercent *
      multNivel *
      multDropVip *
      mult *
      multPity *
      multPergaminhoCarta;
    const rCarta = proximoRng(estado.seed);
    estado.seed = rCarta.proximaSeed;
    if (rCarta.valor * 100 < chanceCarta) {
      personagem.abatesSemCarta[alvo.definicao.id] = 0;
      registrarCartaObtida(personagem, cartaMonstro.id);
      estado.destaqueCarta = {
        cartaId: cartaMonstro.id,
        nome: cartaMonstro.nome,
        efeitoDescricao: cartaMonstro.efeitoDescricao,
      };
      emitirEventoVisual(estado, {
        tipo: 'carta',
        x: alvo.x,
        y: alvo.y,
        texto: cartaMonstro.nome,
        cor: '#ffd75e',
        spriteId: alvo.definicao.id,
      });
      if (analise) {
        registrarEventoAnalise(analise, agoraMs, 0, 0, 0, 1);
      }
      registrarLog(
        estado,
        `[CARTA RARA!] ${cartaMonstro.nome} obtida (${cartaMonstro.efeitoDescricao})`
      );
    } else {
      personagem.abatesSemCarta[alvo.definicao.id] = semCarta + 1;
    }
  }

  const prefixo = alvo.isChefe ? '[CHEFE] ' : alvo.isElite ? '[ELITE] ' : '';
  registrarLog(
    estado,
    `${prefixo}${alvo.definicao.nome} derrotado (+${xpBaseGanho} XP, +${coroasGanhas} Coroas).`
  );
  if (subiuBase > 0) {
    emitirEventoVisual(estado, {
      tipo: 'nivel',
      x: estado.jogadorX,
      y: estado.jogadorY - 30,
      texto: `NÍVEL ${personagem.nivelBase}!`,
    });
    registrarLog(estado, `Subiu para Nível Base ${personagem.nivelBase}!`);
  }
  if (subiuClasse > 0) {
    registrarLog(
      estado,
      `Subiu para Nível de Classe ${personagem.nivelClasse}!`
    );
  }
}

export function processarTickCombate(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot,
  analise?: EstadoAnalise,
  agoraMs = Date.now(),
  diarioAbates?: Record<string, number>,
  isVip = false,
  quadroContratos?: EstadoQuadroContratos,
  torre?: EstadoTorre | null,
  masmorras?: EstadoMasmorras | null,
  raideSemanal?: EstadoRaideSemanal | null
): void {
  estado.tickAtual += 1;
  estado.eventosVisuais = (estado.eventosVisuais ?? [])
    .map((ev) => ({ ...ev, ticksRestantes: ev.ticksRestantes - 1 }))
    .filter((ev) => ev.ticksRestantes > 0);
  for (const habId of Object.keys(estado.recargaHabilidades)) {
    if (estado.recargaHabilidades[habId] > 0) {
      estado.recargaHabilidades[habId] -= 1;
    }
  }

  estado.pocoesHp = contarPocoesHp(personagem);
  estado.pocoesSp = contarPocoesSp(personagem);
  estado.pesoAtual = calcularPesoAtual(personagem);
  estado.pesoMaximo = calcularPesoMaximo(personagem);
  const stats = calcularEstatisticas(personagem, diarioAbates ?? {});
  const mapa = buscarMapaPorId(estado.mapaAtualId);

  // Recuperação pós-morte na cidade
  if (estado.ticksRecuperacaoRestantes > 0) {
    estado.ticksRecuperacaoRestantes -= 1;
    const progresso =
      1 - estado.ticksRecuperacaoRestantes / TICKS_RECUPERACAO_MORTE;
    personagem.hp = Math.max(1, Math.floor(stats.hpMaximo * progresso));
    personagem.sp = Math.max(1, Math.floor(stats.spMaximo * progresso));
    estado.acaoAtualBot = 'Recuperando na cidade após derrota';

    if (estado.ticksRecuperacaoRestantes === 0) {
      personagem.hp = stats.hpMaximo;
      personagem.sp = stats.spMaximo;
      estado.acaoAtualBot = 'Descansando na cidade';
      registrarLog(estado, 'Você se recuperou totalmente na cidade.');
    }
    return;
  }

  // Reabastecimento automático na cidade
  if (estado.ticksReabastecendoCidade > 0) {
    estado.ticksReabastecendoCidade -= 1;
    estado.acaoAtualBot = 'Vendendo drops e reabastecendo na cidade';
    if (estado.ticksReabastecendoCidade === 0) {
      executarReabastecimentoCidade(personagem, estado, configBot);
      if (configBot.ligado) {
        estado.emCidade = false;
        estado.cacando = true;
        estado.acaoAtualBot = `Voltando para ${mapa.nome}`;
      }
    }
    return;
  }

  // Movimento manual quando bot está desligado (click-to-move)
  if (!estado.cacando || !configBot.ligado) {
    atualizarRespawnsMapa(estado, mapa);
    atualizarMonstrosVivos(estado);
    processarMovimentoJogador(estado);
    estado.acaoAtualBot = estado.jogadorAndando
      ? 'Caminhando no mapa'
      : estado.emCidade
        ? 'Controle manual (na cidade)'
        : 'Explorando o mapa';
    personagem.hp = Math.min(
      stats.hpMaximo,
      personagem.hp + Math.max(1, Math.floor(stats.hpMaximo * 0.015))
    );
    personagem.sp = Math.min(
      stats.spMaximo,
      personagem.sp + Math.max(1, Math.floor(stats.spMaximo * 0.02))
    );
    return;
  }

  if (estado.emTorre) {
    if ((estado.torrePausaTicks ?? 0) > 0) {
      estado.torrePausaTicks = (estado.torrePausaTicks ?? 1) - 1;
      if (estado.torrePausaTicks <= 0) {
        estado.torreResumoAndar = null;
        estado.torreAndar = Math.max(1, torre?.andarAtual ?? (estado.torreAndar ?? 1) + 1);
        estado.torreTicksAndar = 0;
        popularOndaTorre(estado, estado.torreAndar);
      }
      return;
    }
    estado.torreTicksAndar = (estado.torreTicksAndar ?? 0) + 1;
  } else if (estado.masmorraAtiva) {
    estado.masmorraAtiva.ticksDecorridos += 1;
    estado.masmorraAtiva.ticksRestantes -= 1;
    if (estado.masmorraAtiva.ticksRestantes <= 0) {
      registrarLog(estado, '[MASMORRA] Tempo esgotado! Você saiu com os drops coletados.');
      sairMasmorra(personagem, estado);
      return;
    }
  } else if (estado.raideAtiva) {
    const rd = estado.raideAtiva;
    rd.ticksDecorridos += 1;
    const chefe = estado.monstrosNoMapa.find((m) => m.isChefe && m.vivo);
    if (chefe) {
      const pct = chefe.hpAtual / Math.max(1, chefe.hpMaximo);
      if (pct <= 0.4 && rd.fase < 3) {
        rd.fase = 3;
        if (!rd.addsInvocados) {
          rd.addsInvocados = true;
          for (let k = 0; k < 4; k += 1) {
            const ang = (k * Math.PI) / 2;
            const ax = MAPA_LARGURA / 2 + Math.cos(ang) * 70;
            const ay = MAPA_ALTURA / 2 + Math.sin(ang) * 55;
            estado.monstrosNoMapa.push({
              uid: estado.proximoUid++,
              definicao: {
                id: 'sentinela-quebrada',
                nome: 'Cristal do Eclipse',
                nivel: 90,
                hpMaximo: 8000,
                ataque: 180,
                defesa: 40,
                esquiva: 10,
                xpBase: 0,
                xpClasse: 0,
                coroas: 0,
                tabelaDrops: [],
              },
              x: ax,
              y: ay,
              anteriorX: ax,
              anteriorY: ay,
              andando: false,
              caminho: [],
              acumuladorMovMs: 0,
              ticksAteVagar: 40,
              hpAtual: 8000,
              hpMaximo: 8000,
              isElite: false,
              vivo: true,
              ticksRespawnRestantes: 0,
              acumuladorAtaque: 0,
            });
          }
          registrarLog(estado, '[RAIDE] Fase 3: 4 Cristais do Eclipse surgiram e curam o chefe!');
        }
      } else if (pct <= 0.7 && rd.fase < 2) {
        rd.fase = 2;
        registrarLog(estado, '[RAIDE] Fase 2: Fuja dos círculos vermelhos!');
      }

      if (rd.fase >= 2 && rd.ticksDecorridos % 80 === 0) {
        rd.areasPerigo.push({
          id: estado.proximoUid++,
          x: estado.jogadorX,
          y: estado.jogadorY,
          raio: 36,
          ticksRestantes: 40,
          ticksTotal: 40,
        });
      }
      if (rd.fase === 3 && rd.ticksDecorridos % 40 === 0) {
        const addsVivos = estado.monstrosNoMapa.filter(
          (m) => m.vivo && !m.isChefe
        ).length;
        if (addsVivos > 0) {
          chefe.hpAtual = Math.min(
            chefe.hpMaximo,
            chefe.hpAtual + Math.floor(chefe.hpMaximo * 0.015 * addsVivos)
          );
        }
      }
    }

    for (let i = rd.areasPerigo.length - 1; i >= 0; i -= 1) {
      const area = rd.areasPerigo[i];
      area.ticksRestantes -= 1;
      if (area.ticksRestantes <= 0) {
        if (distancia(estado.jogadorX, estado.jogadorY, area.x, area.y) <= area.raio) {
          const danoAoe = Math.max(50, Math.floor(stats.hpMaximo * 0.45));
          personagem.hp = Math.max(0, personagem.hp - danoAoe);
          emitirEventoVisual(estado, {
            tipo: 'dano_recebido',
            x: estado.jogadorX,
            y: estado.jogadorY - 14,
            texto: `-${danoAoe} AOE`,
          });
        }
        rd.areasPerigo.splice(i, 1);
      }
    }
  } else {
    atualizarRespawnsMapa(estado, mapa);
    atualizarEventoMapa(estado, mapa);
    atualizarZonasMapa(estado, mapa);
  }
  atualizarMonstrosVivos(estado);
  for (const m of estado.monstrosNoMapa) {
    if (m.vivo && m.hpAtual <= 0) {
      finalizarMorteMonstro(
        personagem,
        estado,
        mapa,
        m,
        analise,
        agoraMs,
        diarioAbates,
        isVip,
        quadroContratos
      );
    }
  }
  if (estado.raideAtiva) {
    const chefeVivo = estado.monstrosNoMapa.some((m) => m.isChefe && m.vivo);
    if (!chefeVivo) {
      const tempoSeg = Math.max(1, Math.round(estado.raideAtiva.ticksDecorridos / 20));
      const resR = raideSemanal
        ? concluirRaideSemanal(
            personagem,
            raideSemanal,
            tempoSeg,
            estado.raideAtiva.membrosGrupo,
            estado.seed,
            agoraMs
          )
        : { recompensas: [], proximaSeed: estado.seed };
      estado.seed = resR.proximaSeed;
      registrarLog(
        estado,
        `[RAIDE] ${RAIDE_COLOSSO_ECLIPSE.nome} derrotado em ${tempoSeg}s! ${resR.recompensas.join(' · ')}`
      );
      sairRaide(personagem, estado);
      return;
    }
  }
  if (estado.masmorraAtiva) {
    const algumVivo = estado.monstrosNoMapa.some((m) => m.vivo);
    if (!algumVivo) {
      const mAt = estado.masmorraAtiva;
      if (mAt.sala < 3) {
        mAt.sala = (mAt.sala + 1) as 1 | 2 | 3;
        popularSalaMasmorra(estado, mAt.masmorraId, mAt.sala, mAt.membrosGrupo);
        registrarLog(estado, `[MASMORRA] Avançou para a Sala ${mAt.sala}/3!`);
      } else {
        const tempoSeg = Math.max(1, Math.round(mAt.ticksDecorridos / 20));
        const resBau = masmorras
          ? concederBauMasmorra(
              personagem,
              masmorras,
              mAt.masmorraId,
              tempoSeg,
              false,
              mAt.membrosGrupo
            )
          : { nota: 'A' as const, recompensas: [] };
        registrarLog(
          estado,
          `[MASMORRA] Concluída (${tempoSeg}s)! Baú Nota ${resBau.nota}: ${resBau.recompensas.join(' · ')}`
        );
        sairMasmorra(personagem, estado);
        return;
      }
    }
  }
  if (estado.emTorre && !estado.torrePausaTicks) {
    const algumVivo = estado.monstrosNoMapa.some((m) => m.vivo);
    if (!algumVivo) {
      const andarAtual = estado.torreAndar ?? torre?.andarAtual ?? 1;
      const recompensas = torre
        ? concederRecompensasAndarTorre(personagem, torre, agoraMs)
        : [];
      estado.torreResumoAndar = { andar: andarAtual, recompensas };
      estado.torrePausaTicks = 60;
      registrarLog(
        estado,
        `[TORRE] Andar ${andarAtual} vencido! ${recompensas.join(' · ')}`
      );
      return;
    }
  }
  if (
    personagem.mascoteAtivoId &&
    personagem.mascotes?.[personagem.mascoteAtivoId] &&
    estado.tickAtual % 400 === 0
  ) {
    const mAtivo = personagem.mascotes[personagem.mascoteAtivoId];
    mAtivo.fome = Math.max(0, mAtivo.fome - 1);
  }
  aplicarSobrevivenciaESuporte(
    personagem,
    estado,
    configBot,
    stats.hpMaximo,
    stats.spMaximo
  );

  // Modo Farmar Item: verifica conclusão ou move para o melhor mapa/monstro
  let alvoFarmMonstroId: string | null = null;
  if (configBot.farmarItem?.ativo && configBot.farmarItem.itemId) {
    const qtdAtual = contarItemPorId(personagem, configBot.farmarItem.itemId);
    if (qtdAtual >= configBot.farmarItem.quantidadeAlvo) {
      configBot.farmarItem.ativo = false;
      configBot.ligado = false;
      estado.cacando = false;
      estado.acaoAtualBot = 'Meta de farm concluída!';
      registrarLog(
        estado,
        `Farmar item concluído (${qtdAtual}/${configBot.farmarItem.quantidadeAlvo})!`
      );
      return;
    }
    const fontes = melhoresFontesItem(configBot.farmarItem.itemId, 10).filter(
      (f) => !f.ehChefe && f.nivelMinimoMapa <= personagem.nivelBase
    );
    const melhorFonte = fontes[0];
    if (melhorFonte) {
      alvoFarmMonstroId = melhorFonte.monstroId;
      if (estado.mapaAtualId !== melhorFonte.mapaId) {
        selecionarMapa(personagem, estado, melhorFonte.mapaId);
        estado.emCidade = false;
        estado.cacando = true;
      }
    }
  }

  // Verifica ida à cidade (peso ou falta de poções)
  const pesoPct = (estado.pesoAtual / estado.pesoMaximo) * 100;
  const precisaVoltarPeso =
    configBot.cidade.voltarPorPeso &&
    pesoPct >= configBot.cidade.pesoMaximoPercent;
  const precisaVoltarPocao =
    configBot.cidade.voltarSemPocoes && estado.pocoesHp <= 0;

  if (precisaVoltarPeso || precisaVoltarPocao) {
    estado.emCidade = true;
    estado.sentado = false;
    estado.alvoMonstroUid = null;
    estado.alvoLootUid = null;
    estado.caminhoJogador = [];
    estado.ticksReabastecendoCidade = TICKS_REABASTECER_CIDADE;
    estado.contadoresSessao.idasCidade += 1;
    estado.acaoAtualBot = 'Voltando à cidade para vender e reabastecer';
    registrarLog(
      estado,
      precisaVoltarPeso
        ? 'Peso alto! Voltando à cidade para vender drops.'
        : 'Poções acabaram! Voltando à cidade para reabastecer.'
    );
    return;
  }

  // Verifica sentar para descansar
  const hpPctAtual = (personagem.hp / stats.hpMaximo) * 100;
  const spPctAtual = (personagem.sp / stats.spMaximo) * 100;

  if (
    !estado.sentado &&
    (hpPctAtual <= configBot.sobrevivencia.sentarAbaixoHpPercent ||
      spPctAtual <= configBot.sobrevivencia.sentarAbaixoSpPercent)
  ) {
    estado.sentado = true;
    estado.caminhoJogador = [];
    estado.jogadorAndando = false;
    estado.acaoAtualBot = 'Sentado recuperando HP/SP';
  }

  if (estado.sentado) {
    const ganhoHp = Math.max(2, Math.floor(stats.hpMaximo * 0.03));
    const ganhoSp = Math.max(2, Math.floor(stats.spMaximo * 0.04));
    personagem.hp = Math.min(stats.hpMaximo, personagem.hp + ganhoHp);
    personagem.sp = Math.min(stats.spMaximo, personagem.sp + ganhoSp);
    estado.acaoAtualBot = 'Sentado recuperando HP/SP';
    if (estado.tickAtual % 6 === 0) {
      emitirEventoVisual(estado, {
        tipo: 'cura',
        x: estado.jogadorX,
        y: estado.jogadorY - 18,
        texto: `+${ganhoHp}`,
      });
    }
    if (personagem.hp >= stats.hpMaximo && personagem.sp >= stats.spMaximo) {
      estado.sentado = false;
    } else {
      return;
    }
  }

  // 1) Coletar loot do chão dentro do raio
  if (configBot.coleta.coletarDoChao && estado.lootsNoChao.length > 0) {
    const ignorados = new Set(configBot.coleta.itensIgnorados);
    const ignorarMatComuns = Boolean(configBot.coleta.ignorarMateriaisComuns);
    const lootsValidos = estado.lootsNoChao
      .filter((l) => {
        if (ignorados.has(l.itemId)) return false;
        if (ignorarMatComuns && l.raridade === 'comum') {
          const defL = buscarDefinicaoItem(l.itemId);
          if (defL?.categoria === 'material') return false;
        }
        return (
          distancia(estado.jogadorX, estado.jogadorY, l.x, l.y) <=
          configBot.coleta.raioColeta
        );
      })
      .sort(
        (a, b) =>
          distancia(estado.jogadorX, estado.jogadorY, a.x, a.y) -
          distancia(estado.jogadorX, estado.jogadorY, b.x, b.y)
      );

    if (lootsValidos.length > 0) {
      const lootAlvo = lootsValidos[0];
      estado.alvoLootUid = lootAlvo.uid;
      estado.acaoAtualBot = `Indo pegar ${lootAlvo.nome}`;
      avancarPassoAStarJogador(estado, lootAlvo.x, lootAlvo.y);
      processarMovimentoJogador(estado);
      if (
        distancia(estado.jogadorX, estado.jogadorY, lootAlvo.x, lootAlvo.y) <=
        ALCANCE_COLETA
      ) {
        coletarLoot(personagem, estado, lootAlvo, analise, agoraMs);
      }
      return;
    }
  }

  // 2) Escolher ou manter alvo no mapa conforme filtro de Caçada
  if (estado.raideAtiva && configBot.modoRaide !== false) {
    const areaEmCima = estado.raideAtiva.areasPerigo.find(
      (a) => distancia(estado.jogadorX, estado.jogadorY, a.x, a.y) <= a.raio + 4
    );
    if (areaEmCima) {
      const dx = estado.jogadorX - areaEmCima.x || 1;
      const dy = estado.jogadorY - areaEmCima.y || 0;
      const d = Math.max(1, Math.hypot(dx, dy));
      const safeX = Math.max(24, Math.min(MAPA_LARGURA - 24, areaEmCima.x + (dx / d) * (areaEmCima.raio + 24)));
      const safeY = Math.max(24, Math.min(MAPA_ALTURA - 24, areaEmCima.y + (dy / d) * (areaEmCima.raio + 24)));
      estado.acaoAtualBot = 'Desviando de área vermelha';
      avancarPassoAStarJogador(estado, safeX, safeY);
      processarMovimentoJogador(estado);
      return;
    }
  }

  const idsPermitidos =
    estado.emTorre || estado.masmorraAtiva || estado.raideAtiva
      ? new Set(estado.monstrosNoMapa.map((m) => m.definicao.id))
      : alvoFarmMonstroId
      ? new Set([alvoFarmMonstroId])
      : new Set(
          configBot.alvosPorMapa[mapa.id] ?? mapa.monstros.map((m) => m.id)
        );
  const addRaideVivo =
    estado.raideAtiva && configBot.modoRaide !== false
      ? estado.monstrosNoMapa.find((m) => m.vivo && !m.isChefe)
      : undefined;
  const priorizarChefe = configBot.cacarChefe !== false;
  const chefeVivo =
    !addRaideVivo && priorizarChefe
      ? estado.monstrosNoMapa.find((m) => m.vivo && m.isChefe)
      : undefined;

  let alvo = addRaideVivo
    ? addRaideVivo
    : chefeVivo
      ? chefeVivo
    : estado.monstrosNoMapa.find(
        (m) =>
          m.uid === estado.alvoMonstroUid &&
          m.vivo &&
          (idsPermitidos.has(m.definicao.id) || m.isChefe)
      );

  if (!alvo) {
    const zonasParaCaca =
      configBot.cacarNaZona &&
      !estado.emTorre &&
      !estado.masmorraAtiva &&
      !estado.raideAtiva
        ? estado.zonasAtivas
        : undefined;
    const candidatos = estado.monstrosNoMapa
      .filter((m) => m.vivo && idsPermitidos.has(m.definicao.id))
      .sort((a, b) => {
        if (zonasParaCaca && zonasParaCaca.length > 0) {
          const za = obterZonaNoPonto(zonasParaCaca, a.x, a.y);
          const zb = obterZonaNoPonto(zonasParaCaca, b.x, b.y);
          const pa = za ? (za.tipo === 'zona_abencoada' ? 2 : 1) : 0;
          const pb = zb ? (zb.tipo === 'zona_abencoada' ? 2 : 1) : 0;
          if (pa !== pb) return pb - pa;
        }
        return (
          distancia(estado.jogadorX, estado.jogadorY, a.x, a.y) -
          distancia(estado.jogadorX, estado.jogadorY, b.x, b.y)
        );
      });
    alvo = candidatos[0];
  }
  estado.alvoMonstroUid = alvo ? alvo.uid : null;

  if (!alvo) {
    estado.acaoAtualBot = 'Procurando próximo monstro...';
    processarMovimentoJogador(estado);
    return;
  }

  const distAlvo = distancia(estado.jogadorX, estado.jogadorY, alvo.x, alvo.y);
  if (distAlvo > ALCANCE_ATAQUE) {
    estado.acaoAtualBot = `Indo até ${alvo.definicao.nome}`;
    avancarPassoAStarJogador(estado, alvo.x, alvo.y);
    processarMovimentoJogador(estado);
    return;
  }

  // Alvo alcançado: para de andar
  estado.caminhoJogador = [];
  estado.jogadorAndando = false;
  estado.jogadorAnteriorX = estado.jogadorX;
  estado.jogadorAnteriorY = estado.jogadorY;

  // 3) Combate no alcance com tempo de golpe vindo da velocidade de ataque
  estado.acaoAtualBot = `Atacando ${alvo.definicao.nome}`;
  const modCartas = calcularModificadoresCartasCombate(
    personagem,
    alvo.definicao.id
  );
  const multCarta = 1 + modCartas.danoExtraPercent / 100;
  const segundosPorTick = DURACAO_TICK_MS / 1000;
  const duracaoGolpeMs = Math.max(
    220,
    Math.round(1000 / Math.max(0.5, stats.velocidadeAtaque))
  );
  const atrasoMs = Math.round(duracaoGolpeMs * 0.5);

  estado.acumuladorAtaqueJogador += stats.velocidadeAtaque * segundosPorTick;

  while (estado.acumuladorAtaqueJogador >= 1 && alvo.hpAtual > 0) {
    estado.acumuladorAtaqueJogador -= 1;

    let usouHabilidade = false;
    if (configBot.ataque.modo !== 'so_basico') {
      const reservaMinimaSp = Math.floor(
        (stats.spMaximo * configBot.ataque.reservaSpBuffs) / 100
      );

      for (const habId of configBot.ataque.rotacaoHabilidades) {
        if (!habId) continue;
        const nivel = personagem.habilidadesAprendidas?.[habId] ?? 0;
        if (nivel <= 0) continue;
        if ((estado.recargaHabilidades[habId] ?? 0) > 0) continue;

        const defHab = buscarHabilidadeClasse(personagem.classe, habId);
        if (
          !defHab ||
          (defHab.tipo !== 'ativa' &&
            defHab.tipo !== 'area' &&
            defHab.tipo !== 'cura')
        ) {
          continue;
        }
        if (personagem.sp - defHab.custoSp < reservaMinimaSp) continue;

        if (defHab.curaHpBase && personagem.hp >= stats.hpMaximo * 0.85) {
          continue;
        }

        personagem.sp -= defHab.custoSp;
        estado.recargaHabilidades[habId] = defHab.recargaTicks;
        usouHabilidade = true;

        if (defHab.curaHpBase) {
          const cura = defHab.curaHpBase + (nivel - 1) * 20;
          personagem.hp = Math.min(stats.hpMaximo, personagem.hp + cura);
          emitirEventoVisual(estado, {
            tipo: 'cura',
            x: estado.jogadorX,
            y: estado.jogadorY - 22,
            texto: `+${cura}`,
            habilidadeNome: `${defHab.nome}!`,
          });
          registrarLog(estado, `${defHab.nome} recuperou ${cura} HP.`);
        } else {
          const baseAtk = defHab.usaAtaqueMagico
            ? stats.ataqueMagico
            : stats.ataqueFisico;
          const mult = defHab.multiplicadorDano + (nivel - 1) * 0.12;
          const multElem = calcularMultElemContraMonstro(defHab.elemento, alvo);
          const danoSkill = Math.max(
            1,
            Math.floor(
              (baseAtk * mult - alvo.definicao.defesa * 0.5) *
                multCarta *
                multElem
            )
          );
          alvo.hpAtual = Math.max(0, alvo.hpAtual - danoSkill);
          tentarAplicarStatusSkill(estado, alvo, defHab, nivel, danoSkill);
          estado.ultimoAtaqueTick = estado.tickAtual;
          estado.ultimoAlvoX = alvo.x;
          estado.ultimoAlvoY = alvo.y;

          if (modCartas.rouboHpPercent > 0) {
            const roubo = Math.max(
              1,
              Math.floor((danoSkill * modCartas.rouboHpPercent) / 100)
            );
            personagem.hp = Math.min(stats.hpMaximo, personagem.hp + roubo);
          }

          const fxTipo = escolherFxSkill(defHab);
          const vantagemElem =
            multElem >= 1.25
              ? 'fraco'
              : multElem <= 0.75
                ? 'resiste'
                : undefined;
          emitirEventoVisual(estado, {
            tipo: 'skill',
            x: alvo.x,
            y: alvo.y - 18,
            texto: `${danoSkill}`,
            cor: COR_ELEMENTO[defHab.elemento],
            vantagemElem,
            habilidadeNome: `${defHab.nome}!`,
            skillId: habId,
            fxTipo,
            atacanteX: estado.jogadorX,
            atacanteY: estado.jogadorY,
            alvoX: alvo.x,
            alvoY: alvo.y,
            alvoUid: alvo.uid,
            duracaoGolpeMs,
            atrasoMs,
          });
          if (defHab.tipo === 'area') {
            for (const m of estado.monstrosNoMapa) {
              if (!m.vivo || m.uid === alvo.uid) continue;
              if (distancia(alvo.x, alvo.y, m.x, m.y) <= 56) {
                m.hpAtual = Math.max(0, m.hpAtual - danoSkill);
                emitirEventoVisual(estado, {
                  tipo: 'dano',
                  x: m.x,
                  y: m.y - 18,
                  texto: `${danoSkill}`,
                  cor: COR_ELEMENTO[defHab.elemento],
                });
              }
            }
          }
          registrarLog(
            estado,
            `${defHab.nome} causou ${danoSkill} em ${alvo.definicao.nome}!`
          );
        }
        break;
      }
    }

    if (usouHabilidade) continue;
    if (configBot.ataque.modo === 'so_habilidades') continue;

    const rAcerto = proximoRng(estado.seed);
    estado.seed = rAcerto.proximaSeed;
    const chanceAcerto = Math.max(
      0.2,
      Math.min(0.98, 0.8 + (stats.precisao - alvo.definicao.esquiva) * 0.008)
    );
    if (rAcerto.valor > chanceAcerto) {
      estado.ultimoAtaqueTick = estado.tickAtual;
      estado.ultimoAlvoX = alvo.x;
      estado.ultimoAlvoY = alvo.y;
      emitirEventoVisual(estado, {
        tipo: 'erro',
        x: alvo.x,
        y: alvo.y - 18,
        texto: 'Errou',
        atacanteX: estado.jogadorX,
        atacanteY: estado.jogadorY,
        alvoX: alvo.x,
        alvoY: alvo.y,
        duracaoGolpeMs,
        atrasoMs,
      });
      continue;
    }

    const rCrit = proximoRng(estado.seed);
    estado.seed = rCrit.proximaSeed;
    const isCrit = rCrit.valor * 100 < stats.critico;

    const rVar = proximoRng(estado.seed);
    estado.seed = rVar.proximaSeed;
    const variacao = 0.9 + rVar.valor * 0.2;

    const danoBruto = stats.ataqueFisico * variacao;
    const reducao = isCrit ? 0 : alvo.definicao.defesa;
    const elemArma = elementoAtaqueJogador(personagem);
    const multElemBasico = calcularMultElemContraMonstro(elemArma, alvo);
    const danoFinal = Math.max(
      1,
      Math.floor(
        (danoBruto - reducao) *
          (isCrit ? 1.5 : 1) *
          multCarta *
          multElemBasico
      )
    );
    alvo.hpAtual = Math.max(0, alvo.hpAtual - danoFinal);
    if (isCrit) {
      const rBleed = proximoRng(estado.seed);
      estado.seed = rBleed.proximaSeed;
      if (rBleed.valor < 0.25) {
        aplicarStatusMonstro(
          estado,
          alvo,
          'sangramento',
          80,
          Math.max(4, Math.floor(danoFinal * 0.15))
        );
      }
    }
    estado.ultimoAtaqueTick = estado.tickAtual;
    estado.ultimoAlvoX = alvo.x;
    estado.ultimoAlvoY = alvo.y;

    const vantagemElem =
      multElemBasico >= 1.25
        ? 'fraco'
        : multElemBasico <= 0.75
          ? 'resiste'
          : undefined;
    emitirEventoVisual(estado, {
      tipo: isCrit ? 'critico' : 'dano',
      x: alvo.x,
      y: alvo.y - 18,
      texto: isCrit ? `${danoFinal}!` : `${danoFinal}`,
      vantagemElem,
      atacanteX: estado.jogadorX,
      atacanteY: estado.jogadorY,
      alvoX: alvo.x,
      alvoY: alvo.y,
      alvoUid: alvo.uid,
      duracaoGolpeMs,
      atrasoMs,
    });

    if (modCartas.rouboHpPercent > 0) {
      const roubo = Math.max(
        1,
        Math.floor((danoFinal * modCartas.rouboHpPercent) / 100)
      );
      personagem.hp = Math.min(stats.hpMaximo, personagem.hp + roubo);
    }
  }

  for (const m of estado.monstrosNoMapa) {
    if (m.vivo && m.hpAtual <= 0) {
      finalizarMorteMonstro(personagem, estado, mapa, m, analise, agoraMs, diarioAbates, isVip, quadroContratos);
    }
  }
  if (!alvo.vivo) {
    return;
  }

  // Contra-ataque do monstro
  if (
    monstroTemStatus(alvo, 'atordoar') ||
    monstroTemStatus(alvo, 'congelar')
  ) {
    return;
  }
  alvo.acumuladorAtaque += 1.0 * segundosPorTick;
  while (alvo.acumuladorAtaque >= 1 && personagem.hp > 0) {
    alvo.acumuladorAtaque -= 1;

    const rEsquiva = proximoRng(estado.seed);
    estado.seed = rEsquiva.proximaSeed;
    const nivelEfetivoM = nivelEfetivoMonstroNoPonto(
      alvo.definicao.nivel,
      alvo.x,
      alvo.y,
      estado.zonasAtivas
    );
    const chanceAcertoMonstro = Math.max(
      0.15,
      Math.min(
        0.95,
        0.75 + (nivelEfetivoM * 1.5 - stats.esquiva) * 0.01
      )
    );
    if (rEsquiva.valor > chanceAcertoMonstro) {
      continue;
    }

    const rVarM = proximoRng(estado.seed);
    estado.seed = rVarM.proximaSeed;
    const danoM = Math.max(
      1,
      Math.floor(
        alvo.definicao.ataque * (0.9 + rVarM.valor * 0.2) -
          stats.defesaFisica * 0.75
      )
    );
    personagem.hp = Math.max(0, personagem.hp - danoM);
    emitirEventoVisual(estado, {
      tipo: 'dano_recebido',
      x: estado.jogadorX,
      y: estado.jogadorY - 18,
      texto: `-${danoM}`,
      atacanteX: alvo.x,
      atacanteY: alvo.y,
      alvoX: estado.jogadorX,
      alvoY: estado.jogadorY,
      duracaoGolpeMs: 400,
      atrasoMs: 200,
    });
  }

  if (personagem.hp <= 0) {
    if (estado.raideAtiva) {
      registrarLog(estado, '[RAIDE] Grupo derrotado na Raide Semanal.');
      sairRaide(personagem, estado);
    }
    if (estado.masmorraAtiva) {
      registrarLog(estado, '[MASMORRA] Você caiu na masmorra, mas manteve o que coletou!');
      sairMasmorra(personagem, estado);
    }
    if (estado.emTorre) {
      estado.emTorre = false;
      estado.torreDerrota = true;
      estado.torreResumoAndar = null;
      estado.torrePausaTicks = 0;
      if (torre) torre.emAndamento = false;
      registrarLog(
        estado,
        `[TORRE] Derrotado no Andar ${estado.torreAndar ?? 1}. Recorde salvo!`
      );
    }
    processarMortePersonagem(personagem, estado, configBot);
    if (analise) {
      encerrarSessaoAnalise(analise, agoraMs);
    }
  }
}
