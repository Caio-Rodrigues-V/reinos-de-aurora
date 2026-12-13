import { calcularEstatisticas } from './formulas';
import { adicionarItemMochila } from './inventory';
import { proximoRng } from './rng';
import type { Personagem } from './types';

export interface EntradaRankingTorre {
  nome: string;
  classe: string;
  andarMaximo: number;
  dataIso: string;
}

export interface EstadoTorre {
  diaIso: string;
  entradasUsadasHoje: number;
  andarAtual: number;
  andarMaximo: number;
  emAndamento: boolean;
  rankingLocal: EntradaRankingTorre[];
}

export function obterDiaBrasiliaIso(agoraMs = Date.now()): string {
  return new Date(agoraMs).toLocaleDateString('en-CA', {
    timeZone: 'America/Sao_Paulo',
  });
}

export function criarEstadoTorrePadrao(agoraMs = Date.now()): EstadoTorre {
  return {
    diaIso: obterDiaBrasiliaIso(agoraMs),
    entradasUsadasHoje: 0,
    andarAtual: 1,
    andarMaximo: 0,
    emAndamento: false,
    rankingLocal: [],
  };
}

export function garantirDiaTorre(
  torre: EstadoTorre,
  agoraMs = Date.now()
): void {
  const hoje = obterDiaBrasiliaIso(agoraMs);
  if (torre.diaIso !== hoje) {
    torre.diaIso = hoje;
    torre.entradasUsadasHoje = 0;
  }
}

export function limiteEntradasTorre(isVip: boolean): number {
  return isVip ? 2 : 1;
}

export function iniciarEntradaTorre(
  torre: EstadoTorre,
  isVip: boolean,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  garantirDiaTorre(torre, agoraMs);
  if (torre.emAndamento) {
    return {
      sucesso: true,
      mensagem: `Continuando Torre Infinita no andar ${torre.andarAtual}.`,
    };
  }
  const limite = limiteEntradasTorre(isVip);
  if (torre.entradasUsadasHoje >= limite) {
    return {
      sucesso: false,
      mensagem: `Limite diário atingido (${torre.entradasUsadasHoje}/${limite} entradas hoje).`,
    };
  }
  torre.entradasUsadasHoje += 1;
  torre.emAndamento = true;
  if (torre.andarAtual < 1) torre.andarAtual = 1;
  return {
    sucesso: true,
    mensagem: `Entrou na Torre Infinita (Andar ${torre.andarAtual})!`,
  };
}

export function simularOndaTorre(
  andar: number
): {
  ehChefe: boolean;
  nomeOnda: string;
  hpTotal: number;
  ataqueInimigo: number;
  defesaInimiga: number;
} {
  const ehChefe = andar % 10 === 0;
  const fator = Math.pow(1.09, andar - 1);
  if (ehChefe) {
    return {
      ehChefe: true,
      nomeOnda: `Guardião do Andar ${andar}`,
      hpTotal: Math.floor(650 * fator),
      ataqueInimigo: Math.floor(42 * Math.pow(1.075, andar - 1)),
      defesaInimiga: Math.floor(14 * Math.pow(1.06, andar - 1)),
    };
  }
  return {
    ehChefe: false,
    nomeOnda: `Onda do Andar ${andar} (3 monstros)`,
    hpTotal: Math.floor(240 * fator),
    ataqueInimigo: Math.floor(22 * Math.pow(1.07, andar - 1)),
    defesaInimiga: Math.floor(8 * Math.pow(1.055, andar - 1)),
  };
}

export function concederRecompensasAndarTorre(
  personagem: Personagem,
  torre: EstadoTorre,
  agoraMs = Date.now()
): string[] {
  const andar = Math.max(1, torre.andarAtual);
  const onda = simularOndaTorre(andar);
  const coroas =
    Math.floor(120 * Math.pow(1.08, andar - 1)) * (onda.ehChefe ? 3 : 1);
  const selos = onda.ehChefe ? 3 : 1;
  personagem.coroas += coroas;
  personagem.selosCaca = (personagem.selosCaca ?? 0) + selos;

  const extras: string[] = [`+${coroas} Coroas`, `+${selos} Selo(s)`];
  if (andar >= 10 && andar % 2 === 0) {
    adicionarItemMochila(personagem, 'minerio-brilhante', 1);
    extras.push('+1 Minério Brilhante');
  } else {
    adicionarItemMochila(personagem, 'minerio-forja', 1);
    extras.push('+1 Minério de Forja');
  }
  if (onda.ehChefe) {
    adicionarItemMochila(personagem, 'pedra-encanto', 1);
    extras.push('+1 Pedra de Encanto');
  }

  torre.andarMaximo = Math.max(torre.andarMaximo, andar);
  torre.andarAtual = andar + 1;

  const hojeIso = obterDiaBrasiliaIso(agoraMs);
  const idx = torre.rankingLocal.findIndex(
    (r) => r.nome === personagem.nome && r.classe === personagem.classe
  );
  if (idx >= 0) {
    if (andar > torre.rankingLocal[idx].andarMaximo) {
      torre.rankingLocal[idx].andarMaximo = andar;
      torre.rankingLocal[idx].dataIso = hojeIso;
    }
  } else {
    torre.rankingLocal.push({
      nome: personagem.nome,
      classe: personagem.classe,
      andarMaximo: andar,
      dataIso: hojeIso,
    });
  }
  torre.rankingLocal.sort((a, b) => b.andarMaximo - a.andarMaximo);
  torre.rankingLocal = torre.rankingLocal.slice(0, 10);
  return extras;
}

export function desafiarAndarTorre(
  personagem: Personagem,
  torre: EstadoTorre,
  seed: number,
  diarioAbates?: Record<string, number>,
  agoraMs = Date.now()
): { sucesso: boolean; vitoria: boolean; mensagem: string; proximaSeed: number } {
  garantirDiaTorre(torre, agoraMs);
  if (!torre.emAndamento) {
    return {
      sucesso: false,
      vitoria: false,
      mensagem: 'Inicie uma entrada na Torre primeiro.',
      proximaSeed: seed,
    };
  }

  const andar = Math.max(1, torre.andarAtual);
  const onda = simularOndaTorre(andar);
  const stats = calcularEstatisticas(personagem, diarioAbates);

  let hpJog = stats.hpMaximo;
  let hpOnda = onda.hpTotal;
  let curSeed = seed;

  const dpsBase = Math.max(stats.ataqueFisico, stats.ataqueMagico);
  const danoPorGolpe = Math.max(5, dpsBase - Math.floor(onda.defesaInimiga * 0.6));
  const danoMonstro = Math.max(1, onda.ataqueInimigo - Math.floor(stats.defesaFisica * 0.7));

  let turnos = 0;
  while (hpJog > 0 && hpOnda > 0 && turnos < 120) {
    turnos += 1;
    const r = proximoRng(curSeed);
    curSeed = r.proximaSeed;
    const isCrit = r.valor * 100 < stats.critico;
    const golpesNoTurno = Math.max(1, Math.round(stats.velocidadeAtaque));
    const danoJog = Math.floor(danoPorGolpe * golpesNoTurno * (isCrit ? 1.5 : 1));
    hpOnda -= danoJog;
    if (hpOnda <= 0) break;

    const rEsq = proximoRng(curSeed);
    curSeed = rEsq.proximaSeed;
    const chanceDesviar = Math.min(0.6, Math.max(0.05, stats.esquiva / (stats.esquiva + andar * 6)));
    if (rEsq.valor >= chanceDesviar) {
      hpJog -= danoMonstro;
    }
  }

  if (hpOnda > 0) {
    torre.emAndamento = false;
    return {
      sucesso: true,
      vitoria: false,
      mensagem: `Derrotado no Andar ${andar} (${onda.nomeOnda}). Tente novamente amanhã!`,
      proximaSeed: curSeed,
    };
  }

  // Recompensas por andar
  const extras = concederRecompensasAndarTorre(personagem, torre, agoraMs);

  return {
    sucesso: true,
    vitoria: true,
    mensagem: `Andar ${andar} vencido! ${extras.join(' · ')}.`,
    proximaSeed: curSeed,
  };
}
