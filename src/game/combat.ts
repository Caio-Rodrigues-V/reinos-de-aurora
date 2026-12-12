import {
  encerrarSessaoAnalise,
  iniciarNovaSessaoAnalise,
  registrarEventoAnalise,
  type EstadoAnalise,
} from './analytics';
import type { ConfiguracaoBot } from './bot';
import { registrarCartaObtida } from './cards';
import { ganharXpBase, ganharXpClasse } from './character';
import { buscarCartaPorMonstroId } from './data/cards';
import { buscarHabilidadeClasse } from './data/classes';
import { COR_ELEMENTO } from './data/skills';
import {
  MAPAS,
  buscarMapaPorId,
  type DefinicaoMapa,
  type DefinicaoMonstro,
} from './data/maps';
import {
  calcularEstatisticas,
  calcularModificadoresCartasCombate,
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
import { bonusXpAlmasPercent } from './rebirth';
import { calcularBonusDiario, registrarAbateDiario } from './journal';
import { proximoRng, rngInteiro } from './rng';
import { registrarAbateProvaClasse } from './skills';
import type { Personagem } from './types';

export type SeloRisco = 'Seguro' | 'Cuidado' | 'Arriscado';

export interface MonstroNoMapa {
  uid: number;
  definicao: DefinicaoMonstro;
  x: number;
  y: number;
  hpAtual: number;
  hpMaximo: number;
  isElite: boolean;
  vivo: boolean;
  ticksRespawnRestantes: number;
  acumuladorAtaque: number;
}

export interface LootNoChao {
  uid: number;
  itemId: string;
  nome: string;
  x: number;
  y: number;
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
  tipo: 'dano' | 'critico' | 'skill' | 'cura' | 'nivel' | 'loot';
  x: number;
  y: number;
  texto: string;
  cor?: string;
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
  destaqueCarta: { cartaId: string; nome: string; efeitoDescricao: string } | null;
  eventosVisuais: EventoVisualCombate[];
  ultimoAtaqueTick: number;
  ultimoAlvoX: number;
  ultimoAlvoY: number;
  contadoresSessao: ContadoresSessaoBot;
  logCombate: string[];
  itensColetados: Record<string, ItemColetadoResumo>;
}

export const MAPA_LARGURA = 640;
export const MAPA_ALTURA = 360;
const MARGEM_SPAWN = 34;
const QUANTIDADE_MONSTROS_MAPA = 7;
const VELOCIDADE_JOGADOR_TICK = 22;
const ALCANCE_ATAQUE = 36;
const ALCANCE_COLETA = 26;
const TICKS_RESPAWN_MONSTRO = 12; // 3s
const TICKS_REABASTECER_CIDADE = 8; // 2s

export const DURACAO_TICK_MS = 250;
export const TICKS_RECUPERACAO_MORTE = 20; // 5s
const MAX_LINHAS_LOG = 30;

export function criarEstadoCaca(seedInicial = 133742): EstadoCaca {
  const estado: EstadoCaca = {
    seed: seedInicial,
    proximoUid: 1,
    mapaAtualId: MAPAS[0].id,
    emCidade: true,
    cacando: false,
    sentado: false,
    jogadorX: MAPA_LARGURA / 2,
    jogadorY: MAPA_ALTURA / 2,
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
    ultimoAtaqueTick: -10,
    ultimoAlvoX: MAPA_LARGURA / 2,
    ultimoAlvoY: MAPA_ALTURA / 2,
    contadoresSessao: {
      abates: 0,
      pocoesHpUsadas: 0,
      pocoesSpUsadas: 0,
      itensColetados: 0,
      idasCidade: 0,
    },
    logCombate: ['Você está descansando na cidade inicial.'],
    itensColetados: {},
  };

  popularMapa(estado, buscarMapaPorId(estado.mapaAtualId));
  return estado;
}

function registrarLog(estado: EstadoCaca, mensagem: string): void {
  estado.logCombate.unshift(mensagem);
  if (estado.logCombate.length > MAX_LINHAS_LOG) {
    estado.logCombate.length = MAX_LINHAS_LOG;
  }
}

function emitirEventoVisual(
  estado: EstadoCaca,
  tipo: EventoVisualCombate['tipo'],
  x: number,
  y: number,
  texto: string,
  cor?: string
): void {
  estado.eventosVisuais.push({
    id: estado.proximoUid++,
    tipo,
    x,
    y,
    texto,
    cor,
    ticksRestantes: 5,
  });
  if (estado.eventosVisuais.length > 18) {
    estado.eventosVisuais.shift();
  }
}

function distancia(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function moverAte(
  estado: EstadoCaca,
  destinoX: number,
  destinoY: number,
  passo: number
): boolean {
  const dx = destinoX - estado.jogadorX;
  const dy = destinoY - estado.jogadorY;
  const dist = Math.hypot(dx, dy);
  if (dist <= passo || dist === 0) {
    estado.jogadorX = destinoX;
    estado.jogadorY = destinoY;
    return true;
  }
  estado.jogadorX += (dx / dist) * passo;
  estado.jogadorY += (dy / dist) * passo;
  return false;
}

function sortearPosicaoMapa(estado: EstadoCaca): { x: number; y: number } {
  const rx = rngInteiro(estado.seed, MARGEM_SPAWN, MAPA_LARGURA - MARGEM_SPAWN);
  estado.seed = rx.proximaSeed;
  const ry = rngInteiro(estado.seed, MARGEM_SPAWN, MAPA_ALTURA - MARGEM_SPAWN);
  estado.seed = ry.proximaSeed;
  return { x: rx.valor, y: ry.valor };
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
  estado.jogadorX = MAPA_LARGURA / 2;
  estado.jogadorY = MAPA_ALTURA / 2;

  for (let i = 0; i < QUANTIDADE_MONSTROS_MAPA; i += 1) {
    estado.monstrosNoMapa.push(criarMonstroNoMapa(estado, mapa, false));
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

  if (piorGolpesParaMorrer >= 12) {
    return 'Seguro';
  }
  if (piorGolpesParaMorrer >= 5) {
    return 'Cuidado';
  }
  return 'Arriscado';
}

export function selecionarMapa(
  personagem: Personagem,
  estado: EstadoCaca,
  mapaId: string
): { sucesso: boolean; mensagem: string } {
  const mapa = buscarMapaPorId(mapaId);
  if (personagem.nivelBase < mapa.nivelMinimo) {
    return {
      sucesso: false,
      mensagem: `${mapa.nome} exige Nível Base ${mapa.nivelMinimo}.`,
    };
  }

  estado.mapaAtualId = mapa.id;
  estado.acumuladorAtaqueJogador = 0;
  popularMapa(estado, mapa);

  if (estado.cacando && !estado.emCidade) {
    registrarLog(estado, `Você avançou para ${mapa.nome}.`);
  }

  return { sucesso: true, mensagem: `Mapa selecionado: ${mapa.nome}.` };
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
  estado.acumuladorAtaqueJogador = 0;
  estado.ticksRecuperacaoRestantes = TICKS_RECUPERACAO_MORTE;
  estado.acaoAtualBot = 'Recuperando na cidade após derrota';
  personagem.hp = 1;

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
  for (let i = 0; i < estado.monstrosNoMapa.length; i += 1) {
    const m = estado.monstrosNoMapa[i];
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
        i.itemId === 'frasco-verde'
    );
    if (pocaoHp && usarConsumivel(personagem, pocaoHp.uid).sucesso) {
      estado.contadoresSessao.pocoesHpUsadas += 1;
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

  // Suporte: cura de primeiros socorros configurável na fila
  for (const regra of configBot.suporte.fila) {
    if (!regra.ativo) continue;
    if (regra.tipo === 'cura' && (personagem.hp / hpMax) * 100 <= regra.hpAbaixoPercent) {
      if (personagem.sp >= 4) {
        personagem.sp -= 4;
        personagem.hp = Math.min(hpMax, personagem.hp + Math.max(12, Math.floor(hpMax * 0.15)));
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
    registrarLog(estado, `Coletou ${loot.nome} do chão.`);
  } else {
    registrarLog(estado, `Não coube na mochila: ${loot.nome}.`);
  }

  estado.lootsNoChao = estado.lootsNoChao.filter((l) => l.uid !== loot.uid);
  estado.alvoLootUid = null;
}

export function processarTickCombate(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot,
  analise?: EstadoAnalise,
  agoraMs = Date.now(),
  diarioAbates?: Record<string, number>,
  isVip = false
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

  // Descanso passivo na cidade
  if (estado.emCidade || !estado.cacando || !configBot.ligado) {
    estado.acaoAtualBot = 'Controle manual (na cidade)';
    personagem.hp = Math.min(
      stats.hpMaximo,
      personagem.hp + Math.max(1, Math.floor(stats.hpMaximo * 0.04))
    );
    personagem.sp = Math.min(
      stats.spMaximo,
      personagem.sp + Math.max(1, Math.floor(stats.spMaximo * 0.05))
    );
    return;
  }

  atualizarRespawnsMapa(estado, mapa);
  aplicarSobrevivenciaESuporte(
    personagem,
    estado,
    configBot,
    stats.hpMaximo,
    stats.spMaximo
  );

  // Verifica ida à cidade (peso ou falta de poções)
  const pesoPct = (estado.pesoAtual / estado.pesoMaximo) * 100;
  const precisaVoltarPeso =
    configBot.cidade.voltarPorPeso && pesoPct >= configBot.cidade.pesoMaximoPercent;
  const precisaVoltarPocao =
    configBot.cidade.voltarSemPocoes && estado.pocoesHp <= 0;

  if (precisaVoltarPeso || precisaVoltarPocao) {
    estado.emCidade = true;
    estado.sentado = false;
    estado.alvoMonstroUid = null;
    estado.alvoLootUid = null;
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
    estado.acaoAtualBot = 'Sentado recuperando HP/SP';
  }

  if (estado.sentado) {
    personagem.hp = Math.min(
      stats.hpMaximo,
      personagem.hp + Math.max(2, Math.floor(stats.hpMaximo * 0.08))
    );
    personagem.sp = Math.min(
      stats.spMaximo,
      personagem.sp + Math.max(2, Math.floor(stats.spMaximo * 0.09))
    );
    estado.acaoAtualBot = 'Sentado recuperando HP/SP';
    if (personagem.hp >= stats.hpMaximo && personagem.sp >= stats.spMaximo) {
      estado.sentado = false;
    } else {
      return;
    }
  }

  // 1) Coletar loot do chão dentro do raio
  if (configBot.coleta.coletarDoChao && estado.lootsNoChao.length > 0) {
    const ignorados = new Set(configBot.coleta.itensIgnorados);
    const lootsValidos = estado.lootsNoChao
      .filter(
        (l) =>
          !ignorados.has(l.itemId) &&
          distancia(estado.jogadorX, estado.jogadorY, l.x, l.y) <=
            configBot.coleta.raioColeta
      )
      .sort(
        (a, b) =>
          distancia(estado.jogadorX, estado.jogadorY, a.x, a.y) -
          distancia(estado.jogadorX, estado.jogadorY, b.x, b.y)
      );

    if (lootsValidos.length > 0) {
      const lootAlvo = lootsValidos[0];
      estado.alvoLootUid = lootAlvo.uid;
      estado.acaoAtualBot = `Indo pegar ${lootAlvo.nome}`;
      moverAte(estado, lootAlvo.x, lootAlvo.y, VELOCIDADE_JOGADOR_TICK);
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
  const idsPermitidos = new Set(
    configBot.alvosPorMapa[mapa.id] ?? mapa.monstros.map((m) => m.id)
  );

  let alvo = estado.monstrosNoMapa.find(
    (m) =>
      m.uid === estado.alvoMonstroUid &&
      m.vivo &&
      idsPermitidos.has(m.definicao.id)
  );

  if (!alvo) {
    const candidatos = estado.monstrosNoMapa
      .filter((m) => m.vivo && idsPermitidos.has(m.definicao.id))
      .sort(
        (a, b) =>
          distancia(estado.jogadorX, estado.jogadorY, a.x, a.y) -
          distancia(estado.jogadorX, estado.jogadorY, b.x, b.y)
      );
    alvo = candidatos[0];
    estado.alvoMonstroUid = alvo ? alvo.uid : null;
  }

  if (!alvo) {
    estado.acaoAtualBot = 'Procurando próximo monstro...';
    return;
  }

  const distAlvo = distancia(estado.jogadorX, estado.jogadorY, alvo.x, alvo.y);
  if (distAlvo > ALCANCE_ATAQUE) {
    estado.acaoAtualBot = `Indo até ${alvo.definicao.nome}`;
    moverAte(estado, alvo.x, alvo.y, VELOCIDADE_JOGADOR_TICK);
    return;
  }

  // 3) Combate corpo a corpo no alcance
  estado.acaoAtualBot = `Atacando ${alvo.definicao.nome}`;
  const modCartas = calcularModificadoresCartasCombate(
    personagem,
    alvo.definicao.id
  );
  const multCarta = 1 + modCartas.danoExtraPercent / 100;
  const segundosPorTick = DURACAO_TICK_MS / 1000;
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
          emitirEventoVisual(
            estado,
            'cura',
            estado.jogadorX,
            estado.jogadorY - 18,
            `+${cura}`
          );
          registrarLog(estado, `${defHab.nome} recuperou ${cura} HP.`);
        } else {
          const baseAtk = defHab.usaAtaqueMagico
            ? stats.ataqueMagico
            : stats.ataqueFisico;
          const mult = defHab.multiplicadorDano + (nivel - 1) * 0.12;
          const danoSkill = Math.max(
            1,
            Math.floor((baseAtk * mult - alvo.definicao.defesa * 0.5) * multCarta)
          );
          alvo.hpAtual = Math.max(0, alvo.hpAtual - danoSkill);
          estado.ultimoAtaqueTick = estado.tickAtual;
          estado.ultimoAlvoX = alvo.x;
          estado.ultimoAlvoY = alvo.y;
          emitirEventoVisual(
            estado,
            'skill',
            alvo.x,
            alvo.y - 16,
            `${danoSkill}`,
            COR_ELEMENTO[defHab.elemento]
          );
          if (modCartas.rouboHpPercent > 0) {
            const roubo = Math.max(
              1,
              Math.floor((danoSkill * modCartas.rouboHpPercent) / 100)
            );
            personagem.hp = Math.min(stats.hpMaximo, personagem.hp + roubo);
          }
          registrarLog(
            estado,
            `${defHab.nome} causou ${danoSkill} em ${alvo.definicao.nome}!`
          );
        }
        break;
      }
    }

    if (usouHabilidade) {
      continue;
    }

    if (configBot.ataque.modo === 'so_habilidades') {
      continue;
    }

    const rAcerto = proximoRng(estado.seed);
    estado.seed = rAcerto.proximaSeed;
    const chanceAcerto = Math.max(
      0.2,
      Math.min(0.98, 0.8 + (stats.precisao - alvo.definicao.esquiva) * 0.008)
    );
    if (rAcerto.valor > chanceAcerto) {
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
    const danoFinal = Math.max(
      1,
      Math.floor((danoBruto - reducao) * (isCrit ? 1.5 : 1) * multCarta)
    );
    alvo.hpAtual = Math.max(0, alvo.hpAtual - danoFinal);
    estado.ultimoAtaqueTick = estado.tickAtual;
    estado.ultimoAlvoX = alvo.x;
    estado.ultimoAlvoY = alvo.y;
    emitirEventoVisual(
      estado,
      isCrit ? 'critico' : 'dano',
      alvo.x,
      alvo.y - 16,
      isCrit ? `${danoFinal}!` : `${danoFinal}`
    );
    if (modCartas.rouboHpPercent > 0) {
      const roubo = Math.max(
        1,
        Math.floor((danoFinal * modCartas.rouboHpPercent) / 100)
      );
      personagem.hp = Math.min(stats.hpMaximo, personagem.hp + roubo);
    }
  }

  if (alvo.hpAtual <= 0) {
    alvo.vivo = false;
    alvo.ticksRespawnRestantes = TICKS_RESPAWN_MONSTRO;
    estado.alvoMonstroUid = null;

    const mult = alvo.isElite ? 3 : 1;
    const bonusDiario = calcularBonusDiario(diarioAbates ?? {});
    const bonusVipXp = isVip ? 30 : 0;
    const multAlmas =
      1 +
      (bonusXpAlmasPercent(personagem.almasEstelares ?? 0) +
        bonusDiario.bonusXpPercent +
        bonusVipXp) /
        100;
    const xpBaseGanho = Math.floor(alvo.definicao.xpBase * mult * multAlmas);
    const xpClasseGanho = Math.floor(alvo.definicao.xpClasse * mult * multAlmas);
    const coroasGanhas = alvo.definicao.coroas * mult;

    const subiuBase = ganharXpBase(personagem, xpBaseGanho);
    const subiuClasse = ganharXpClasse(personagem, xpClasseGanho);
    personagem.coroas += coroasGanhas;
    estado.totalAbates += 1;
    estado.contadoresSessao.abates += 1;
    if (diarioAbates) {
      registrarAbateDiario(diarioAbates, alvo.definicao.id);
    }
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
    registrarAbateProvaClasse(personagem, alvo.definicao.id);

    if (!alvo.isElite) {
      estado.monstrosComunsMortos += 1;
    }

    const multDropVip = isVip ? 1.2 : 1;
    for (const drop of alvo.definicao.tabelaDrops) {
      const chance = Math.min(100, drop.chancePercent * mult * multDropVip);
      const rDrop = proximoRng(estado.seed);
      estado.seed = rDrop.proximaSeed;
      if (rDrop.valor * 100 < chance) {
        const ox = rngInteiro(estado.seed, -14, 14);
        estado.seed = ox.proximaSeed;
        const oy = rngInteiro(estado.seed, -14, 14);
        estado.seed = oy.proximaSeed;
        estado.lootsNoChao.push({
          uid: estado.proximoUid++,
          itemId: drop.itemId,
          nome: drop.nome,
          x: Math.max(16, Math.min(MAPA_LARGURA - 16, alvo.x + ox.valor)),
          y: Math.max(16, Math.min(MAPA_ALTURA - 16, alvo.y + oy.valor)),
        });
      }
    }

    const cartaMonstro = buscarCartaPorMonstroId(alvo.definicao.id);
    if (cartaMonstro) {
      const chanceCarta = cartaMonstro.chanceDropPercent * mult;
      const rCarta = proximoRng(estado.seed);
      estado.seed = rCarta.proximaSeed;
      if (rCarta.valor * 100 < chanceCarta) {
        registrarCartaObtida(personagem, cartaMonstro.id);
        estado.destaqueCarta = {
          cartaId: cartaMonstro.id,
          nome: cartaMonstro.nome,
          efeitoDescricao: cartaMonstro.efeitoDescricao,
        };
        if (analise) {
          registrarEventoAnalise(analise, agoraMs, 0, 0, 0, 1);
        }
        registrarLog(
          estado,
          `[CARTA RARA!] ${cartaMonstro.nome} obtida (${cartaMonstro.efeitoDescricao})`
        );
      }
    }

    const prefixo = alvo.isElite ? '[ELITE] ' : '';
    registrarLog(
      estado,
      `${prefixo}${alvo.definicao.nome} derrotado (+${xpBaseGanho} XP, +${coroasGanhas} Coroas).`
    );
    if (subiuBase > 0) {
      emitirEventoVisual(
        estado,
        'nivel',
        estado.jogadorX,
        estado.jogadorY - 24,
        `Nv. ${personagem.nivelBase}!`
      );
      registrarLog(estado, `Subiu para Nível Base ${personagem.nivelBase}!`);
    }
    if (subiuClasse > 0) {
      registrarLog(estado, `Subiu para Nível de Classe ${personagem.nivelClasse}!`);
    }
    return;
  }

  // Contra-ataque do monstro
  alvo.acumuladorAtaque += 1.0 * segundosPorTick;
  while (alvo.acumuladorAtaque >= 1 && personagem.hp > 0) {
    alvo.acumuladorAtaque -= 1;

    const rEsquiva = proximoRng(estado.seed);
    estado.seed = rEsquiva.proximaSeed;
    const chanceAcertoMonstro = Math.max(
      0.15,
      Math.min(
        0.95,
        0.75 + (alvo.definicao.nivel * 1.5 - stats.esquiva) * 0.01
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
  }

  if (personagem.hp <= 0) {
    processarMortePersonagem(personagem, estado, configBot);
    if (analise) {
      encerrarSessaoAnalise(analise, agoraMs);
    }
  }
}
