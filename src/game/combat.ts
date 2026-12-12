import { ganharXpBase, ganharXpClasse } from './character';
import {
  MAPAS,
  buscarMapaPorId,
  type DefinicaoMapa,
  type DefinicaoMonstro,
} from './data/maps';
import { calcularEstatisticas } from './formulas';
import { proximoRng, rngInteiro } from './rng';
import type { Personagem } from './types';

export type SeloRisco = 'Seguro' | 'Cuidado' | 'Arriscado';

export interface MonstroAtivo {
  definicao: DefinicaoMonstro;
  hpAtual: number;
  hpMaximo: number;
  isElite: boolean;
  acumuladorAtaque: number;
}

export interface ItemColetadoResumo {
  itemId: string;
  nome: string;
  quantidade: number;
}

export interface EstadoCaca {
  seed: number;
  mapaAtualId: string;
  emCidade: boolean;
  cacando: boolean;
  ticksRecuperacaoRestantes: number;
  monstrosComunsMortos: number;
  totalAbates: number;
  monstroAtual: MonstroAtivo | null;
  acumuladorAtaqueJogador: number;
  tickAtual: number;
  logCombate: string[];
  itensColetados: Record<string, ItemColetadoResumo>;
}

export const DURACAO_TICK_MS = 250;
export const TICKS_RECUPERACAO_MORTE = 20; // 5 segundos
const MAX_LINHAS_LOG = 30;

export function criarEstadoCaca(seedInicial = 133742): EstadoCaca {
  return {
    seed: seedInicial,
    mapaAtualId: MAPAS[0].id,
    emCidade: true,
    cacando: false,
    ticksRecuperacaoRestantes: 0,
    monstrosComunsMortos: 0,
    totalAbates: 0,
    monstroAtual: null,
    acumuladorAtaqueJogador: 0,
    tickAtual: 0,
    logCombate: ['Você está descansando na cidade inicial.'],
    itensColetados: {},
  };
}

function registrarLog(estado: EstadoCaca, mensagem: string): void {
  estado.logCombate.unshift(mensagem);
  if (estado.logCombate.length > MAX_LINHAS_LOG) {
    estado.logCombate.length = MAX_LINHAS_LOG;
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
    const danoMonstro = Math.max(1, m.ataque - Math.floor(stats.defesaFisica * 0.75));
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
  estado.monstroAtual = null;
  estado.acumuladorAtaqueJogador = 0;

  if (estado.cacando && !estado.emCidade) {
    estado.monstroAtual = gerarProximoMonstro(estado, mapa);
    registrarLog(estado, `Você avançou para ${mapa.nome}.`);
  }

  return { sucesso: true, mensagem: `Mapa selecionado: ${mapa.nome}.` };
}

export function alternarCaca(
  personagem: Personagem,
  estado: EstadoCaca
): { sucesso: boolean; mensagem: string } {
  if (estado.ticksRecuperacaoRestantes > 0) {
    return {
      sucesso: false,
      mensagem: 'Aguarde a recuperação na cidade antes de caçar.',
    };
  }

  if (estado.cacando) {
    estado.cacando = false;
    estado.emCidade = true;
    estado.monstroAtual = null;
    estado.acumuladorAtaqueJogador = 0;
    registrarLog(estado, 'Caça pausada. Você retornou à cidade.');
    return { sucesso: true, mensagem: 'Caça desligada.' };
  }

  const mapa = buscarMapaPorId(estado.mapaAtualId);
  if (personagem.nivelBase < mapa.nivelMinimo) {
    return {
      sucesso: false,
      mensagem: `Nível insuficiente para ${mapa.nome} (Nv. ${mapa.nivelMinimo}).`,
    };
  }

  estado.cacando = true;
  estado.emCidade = false;
  estado.monstroAtual = gerarProximoMonstro(estado, mapa);
  registrarLog(estado, `Iniciando caça em ${mapa.nome}!`);
  return { sucesso: true, mensagem: 'Caça ligada.' };
}

function gerarProximoMonstro(
  estado: EstadoCaca,
  mapa: DefinicaoMapa
): MonstroAtivo {
  const { valor: indice, proximaSeed } = rngInteiro(
    estado.seed,
    0,
    mapa.monstros.length - 1
  );
  estado.seed = proximaSeed;

  const definicao = mapa.monstros[indice];
  const isElite =
    estado.monstrosComunsMortos > 0 && estado.monstrosComunsMortos % 100 === 0;
  const hpMaximo = isElite ? definicao.hpMaximo * 3 : definicao.hpMaximo;

  if (isElite) {
    registrarLog(
      estado,
      `[ELITE] Um ${definicao.nome} Elite surgiu com 3x HP e recompensas!`
    );
  }

  return {
    definicao,
    hpAtual: hpMaximo,
    hpMaximo,
    isElite,
    acumuladorAtaque: 0,
  };
}

function processarMortePersonagem(
  personagem: Personagem,
  estado: EstadoCaca
): void {
  estado.cacando = false;
  estado.emCidade = true;
  estado.monstroAtual = null;
  estado.acumuladorAtaqueJogador = 0;
  estado.ticksRecuperacaoRestantes = TICKS_RECUPERACAO_MORTE;
  personagem.hp = 1;

  if (personagem.classe === 'aprendiz') {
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

export function processarTickCombate(
  personagem: Personagem,
  estado: EstadoCaca
): void {
  estado.tickAtual += 1;
  const stats = calcularEstatisticas(personagem);

  // Recuperação pós-morte na cidade
  if (estado.ticksRecuperacaoRestantes > 0) {
    estado.ticksRecuperacaoRestantes -= 1;
    const progresso =
      1 - estado.ticksRecuperacaoRestantes / TICKS_RECUPERACAO_MORTE;
    personagem.hp = Math.max(1, Math.floor(stats.hpMaximo * progresso));
    personagem.sp = Math.max(1, Math.floor(stats.spMaximo * progresso));

    if (estado.ticksRecuperacaoRestantes === 0) {
      personagem.hp = stats.hpMaximo;
      personagem.sp = stats.spMaximo;
      registrarLog(estado, 'Você se recuperou totalmente na cidade.');
    }
    return;
  }

  // Regeneração passiva na cidade
  if (estado.emCidade || !estado.cacando) {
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

  const mapa = buscarMapaPorId(estado.mapaAtualId);
  if (!estado.monstroAtual) {
    estado.monstroAtual = gerarProximoMonstro(estado, mapa);
  }

  const alvo = estado.monstroAtual;
  const segundosPorTick = DURACAO_TICK_MS / 1000;

  // Ataque do jogador
  estado.acumuladorAtaqueJogador += stats.velocidadeAtaque * segundosPorTick;
  while (estado.acumuladorAtaqueJogador >= 1 && alvo.hpAtual > 0) {
    estado.acumuladorAtaqueJogador -= 1;

    const rAcerto = proximoRng(estado.seed);
    estado.seed = rAcerto.proximaSeed;
    const chanceAcerto = Math.max(
      0.2,
      Math.min(0.98, 0.8 + (stats.precisao - alvo.definicao.esquiva) * 0.008)
    );

    if (rAcerto.valor > chanceAcerto) {
      registrarLog(estado, `Você errou o golpe em ${alvo.definicao.nome}.`);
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
      Math.floor((danoBruto - reducao) * (isCrit ? 1.5 : 1))
    );

    alvo.hpAtual = Math.max(0, alvo.hpAtual - danoFinal);
    if (isCrit) {
      registrarLog(
        estado,
        `Crítico! ${danoFinal} de dano em ${alvo.definicao.nome}.`
      );
    }
  }

  // Checa morte do monstro
  if (alvo.hpAtual <= 0) {
    const mult = alvo.isElite ? 3 : 1;
    const xpBaseGanho = alvo.definicao.xpBase * mult;
    const xpClasseGanho = alvo.definicao.xpClasse * mult;
    const coroasGanhas = alvo.definicao.coroas * mult;

    const subiuBase = ganharXpBase(personagem, xpBaseGanho);
    const subiuClasse = ganharXpClasse(personagem, xpClasseGanho);
    personagem.coroas += coroasGanhas;
    estado.totalAbates += 1;

    if (!alvo.isElite) {
      estado.monstrosComunsMortos += 1;
    }

    const dropsObtidos: string[] = [];
    for (const drop of alvo.definicao.tabelaDrops) {
      const chance = Math.min(100, drop.chancePercent * mult);
      const rDrop = proximoRng(estado.seed);
      estado.seed = rDrop.proximaSeed;
      if (rDrop.valor * 100 < chance) {
        dropsObtidos.push(drop.nome);
        const atual = estado.itensColetados[drop.itemId];
        if (atual) {
          atual.quantidade += 1;
        } else {
          estado.itensColetados[drop.itemId] = {
            itemId: drop.itemId,
            nome: drop.nome,
            quantidade: 1,
          };
        }
      }
    }

    const prefixo = alvo.isElite ? '[ELITE] ' : '';
    const textoLoot =
      dropsObtidos.length > 0 ? ` · Drops: ${dropsObtidos.join(', ')}` : '';
    registrarLog(
      estado,
      `${prefixo}${alvo.definicao.nome} derrotado (+${xpBaseGanho} XP, +${coroasGanhas} Coroas${textoLoot}).`
    );

    if (subiuBase > 0) {
      registrarLog(
        estado,
        `Subiu para Nível Base ${personagem.nivelBase}!`
      );
    }
    if (subiuClasse > 0) {
      registrarLog(
        estado,
        `Subiu para Nível de Classe ${personagem.nivelClasse}!`
      );
    }

    estado.monstroAtual = gerarProximoMonstro(estado, mapa);
    return;
  }

  // Ataque do monstro (1 ataque/seg base)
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
    processarMortePersonagem(personagem, estado);
  }
}
