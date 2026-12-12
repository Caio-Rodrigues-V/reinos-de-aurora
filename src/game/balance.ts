import { clonarDadosBot, type ConfiguracaoBot } from './bot';
import {
  DURACAO_TICK_MS,
  criarEstadoCaca,
  definirBotLigado,
  processarTickCombate,
  type EstadoCaca,
} from './combat';
import { xpNecessariaBase, xpNecessariaClasse } from './data/attributes';
import { MAPAS } from './data/maps';
import type { Personagem } from './types';

export interface ResultadoSimulacao1Hora {
  xpBaseGanho: number;
  xpClasseGanho: number;
  niveisBaseGanhos: number;
  niveisClasseGanhos: number;
  coroasGanhas: number;
  abates: number;
  mortes: number;
}

export interface LinhaTabelaBalanceamento {
  marco: string;
  xpNecessariaTotal: number;
  mapaReferencia: string;
  xpHoraEstimada: number;
  tempoEstimadoHoras: number;
}

export function simularUmaHoraCaca(
  personagem: Personagem,
  estado: EstadoCaca,
  configBot: ConfiguracaoBot
): ResultadoSimulacao1Hora {
  const ticks1Hora = Math.floor((3600 * 1000) / DURACAO_TICK_MS); // 14.400 ticks

  const nivelBaseAntes = personagem.nivelBase;
  const nivelClasseAntes = personagem.nivelClasse;
  const coroasAntes = personagem.coroas;
  const abatesAntes = estado.totalAbates;
  const xpBaseAntes = personagem.xpBase;
  const xpClasseAntes = personagem.xpClasse;

  // Garante que o bot esteja ativo no mapa atual durante a simulação
  const estavaLigado = configBot.ligado;
  if (!estavaLigado) {
    definirBotLigado(personagem, estado, configBot, true);
  }

  let mortes = 0;
  let agoraMs = Date.now();
  for (let i = 0; i < ticks1Hora; i += 1) {
    const estavaRecuperando = estado.ticksRecuperacaoRestantes > 0;
    agoraMs += DURACAO_TICK_MS;
    processarTickCombate(personagem, estado, configBot, undefined, agoraMs);
    if (!estavaRecuperando && estado.ticksRecuperacaoRestantes > 0) {
      mortes += 1;
      // Na simulação de 1h, retoma após recuperação para medir taxa contínua
    }
    if (
      estado.ticksRecuperacaoRestantes === 0 &&
      !estado.cacando &&
      configBot.ligado === false &&
      mortes > 0
    ) {
      definirBotLigado(personagem, estado, configBot, true);
    }
  }

  if (!estavaLigado) {
    definirBotLigado(personagem, estado, configBot, false);
  }

  return {
    xpBaseGanho: Math.max(0, personagem.xpBase - xpBaseAntes),
    xpClasseGanho: Math.max(0, personagem.xpClasse - xpClasseAntes),
    niveisBaseGanhos: personagem.nivelBase - nivelBaseAntes,
    niveisClasseGanhos: personagem.nivelClasse - nivelClasseAntes,
    coroasGanhas: personagem.coroas - coroasAntes,
    abates: estado.totalAbates - abatesAntes,
    mortes,
  };
}

function mapaRecomendadoParaNivel(nivel: number) {
  let escolhido = MAPAS[0];
  for (const mapa of MAPAS) {
    if (nivel >= mapa.nivelMinimo) {
      escolhido = mapa;
    }
  }
  return escolhido;
}

function xpBaseMediaMapaHora(nivel: number): {
  mapaNome: string;
  xpBaseHora: number;
  xpClasseHora: number;
} {
  const mapa = mapaRecomendadoParaNivel(nivel);
  const mediaBase =
    mapa.monstros.reduce((acc, m) => acc + m.xpBase, 0) /
    mapa.monstros.length;
  const mediaClasse =
    mapa.monstros.reduce((acc, m) => acc + m.xpClasse, 0) /
    mapa.monstros.length;

  // Taxa estimada de ~260 abates/hora considerando deslocamento + combate + respawn
  const abatesPorHora = 260;
  return {
    mapaNome: mapa.nome,
    xpBaseHora: Math.round(mediaBase * abatesPorHora),
    xpClasseHora: Math.round(mediaClasse * abatesPorHora),
  };
}

export function gerarTabelaBalanceamento(): LinhaTabelaBalanceamento[] {
  const linhas: LinhaTabelaBalanceamento[] = [];

  // Marcos de 10 em 10 níveis base até 99
  const marcosBase = [10, 20, 30, 40, 50, 60, 70, 80, 90, 99];
  let xpAcumulada = 0;
  let horasAcumuladas = 0;

  for (let nv = 1; nv < 99; nv += 1) {
    const xpNivel = xpNecessariaBase(nv);
    const est = xpBaseMediaMapaHora(nv);
    xpAcumulada += xpNivel;
    horasAcumuladas += xpNivel / Math.max(1, est.xpBaseHora);

    const proximoNivel = nv + 1;
    if (marcosBase.includes(proximoNivel)) {
      linhas.push({
        marco: `Nível Base ${proximoNivel}`,
        xpNecessariaTotal: xpAcumulada,
        mapaReferencia: est.mapaNome,
        xpHoraEstimada: est.xpBaseHora,
        tempoEstimadoHoras: Math.round(horasAcumuladas * 100) / 100,
      });
    }
  }

  // 1ª Classe (Classe Nv. 10 como Aprendiz)
  let xpClasse1 = 0;
  for (let c = 1; c < 10; c += 1) {
    xpClasse1 += xpNecessariaClasse(c, 'aprendiz');
  }
  const est1 = xpBaseMediaMapaHora(1);
  linhas.push({
    marco: '1ª Classe (Classe Nv. 10)',
    xpNecessariaTotal: xpClasse1,
    mapaReferencia: est1.mapaNome,
    xpHoraEstimada: est1.xpClasseHora,
    tempoEstimadoHoras:
      Math.round((xpClasse1 / Math.max(1, est1.xpClasseHora)) * 100) / 100,
  });

  // 2ª Classe (Classe Nv. 40 na 1ª classe)
  let xpClasse2 = 0;
  let horasClasse2 = 0;
  for (let c = 1; c < 40; c += 1) {
    const xpN = xpNecessariaClasse(c, 'espadachim');
    const est = xpBaseMediaMapaHora(Math.min(60, 10 + c));
    xpClasse2 += xpN;
    horasClasse2 += xpN / Math.max(1, est.xpClasseHora);
  }
  linhas.push({
    marco: '2ª Classe (Classe Nv. 40)',
    xpNecessariaTotal: xpClasse2,
    mapaReferencia: 'Ruínas de Solis / Pântano',
    xpHoraEstimada: xpBaseMediaMapaHora(42).xpClasseHora,
    tempoEstimadoHoras: Math.round(horasClasse2 * 100) / 100,
  });

  // Primeiro Renascer (Base 99 + Classe 50 na 2ª classe)
  let xpClasse50 = 0;
  let horasClasse50 = 0;
  for (let c = 1; c < 50; c += 1) {
    const xpN = xpNecessariaClasse(c, 'paladino');
    const est = xpBaseMediaMapaHora(Math.min(95, 45 + c));
    xpClasse50 += xpN;
    horasClasse50 += xpN / Math.max(1, est.xpClasseHora);
  }
  linhas.push({
    marco: '1º Renascer (Base 99 + Classe 50)',
    xpNecessariaTotal: xpAcumulada + xpClasse50,
    mapaReferencia: 'Pico Estelar',
    xpHoraEstimada: xpBaseMediaMapaHora(85).xpBaseHora,
    tempoEstimadoHoras:
      Math.round(Math.max(horasAcumuladas, horasClasse2 + horasClasse50) * 100) /
      100,
  });

  return linhas;
}

// Mantém referência limpa de utilitário de estado para testes futuros
export function criarSnapshotSimulacao(config: ConfiguracaoBot) {
  return {
    estado: criarEstadoCaca(),
    dadosBot: clonarDadosBot(config),
  };
}
