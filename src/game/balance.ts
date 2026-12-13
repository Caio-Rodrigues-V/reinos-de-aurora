import {
  clonarDadosBot,
  criarConfiguracaoBotPadrao,
  type ConfiguracaoBot,
} from './bot';
import { aumentarAtributo, criarPersonagem } from './character';
import {
  DURACAO_TICK_MS,
  calcularRiscoMapa,
  criarEstadoCaca,
  definirBotLigado,
  processarTickCombate,
  selecionarMapa,
  type EstadoCaca,
} from './combat';
import { xpNecessariaBase, xpNecessariaClasse } from './data/attributes';
import {
  CATALOGO_CLASSES,
  obterTodasHabilidadesClasse,
} from './data/classes';
import { MAPAS } from './data/maps';
import { CAMINHO } from './data/skills';
import {
  comprarItemLoja,
  contarItemPorId,
  equiparItem,
  venderTodosMateriais,
} from './inventory';
import {
  aplicarPerfilSugeridoClasse,
  aplicarRascunhoHabilidades,
  criarRascunhoHabilidades,
  incrementarRascunhoHabilidade,
} from './skills';
import type { AtributoId, ClasseId, Personagem } from './types';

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

export interface FaixaRelatorioJornada {
  faixa: string;
  horas: number;
  mortes: number;
  coroas: number;
  dropsRaros: number;
  cartas: number;
}

export interface RelatorioJornada {
  classeId: ClasseId;
  classeNome: string;
  horasTotal: number;
  mortesTotal: number;
  coroasTotal: number;
  dropsRarosTotal: number;
  cartasTotal: number;
  nivelFinal: number;
  faixas: FaixaRelatorioJornada[];
}

export const CLASSES_PRIMEIRA_SIMULACAO: ClasseId[] = [
  'espadachim',
  'arcanista',
  'batedor',
  'trapaceiro',
  'clerigo',
  'mercador',
];

function faixaParaNivel(nivel: number): number {
  if (nivel >= 91) return 9;
  return Math.min(9, Math.floor((nivel - 1) / 10));
}

const ROTULOS_FAIXAS = [
  '1–10',
  '11–20',
  '21–30',
  '31–40',
  '41–50',
  '51–60',
  '61–70',
  '71–80',
  '81–90',
  '91–99',
];

function distribuirAtributosESkillsBot(
  personagem: Personagem,
  configBot: ConfiguracaoBot,
  classeAlvo: ClasseId
): void {
  const defAlvo = CATALOGO_CLASSES[classeAlvo];
  const rec: AtributoId[] =
    defAlvo.atributosClasse && defAlvo.atributosClasse.length > 0
      ? [...defAlvo.atributosClasse, 'destreza', 'agilidade']
      : ['forca', 'vitalidade', 'agilidade', 'destreza'];

  let guarda = 0;
  while (personagem.pontosAtributoLivres > 0 && guarda < 400) {
    let gastou = false;
    for (const atr of rec) {
      if (personagem.pontosAtributoLivres <= 0) break;
      const r = aumentarAtributo(personagem, atr);
      if (r.sucesso) gastou = true;
    }
    if (!gastou) break;
    guarda += 1;
  }

  if (personagem.pontosHabilidadeLivres > 0) {
    const rasc = criarRascunhoHabilidades(personagem);
    const ordemSug =
      CATALOGO_CLASSES[personagem.classe].perfilBotSugerido
        ?.rotacaoHabilidades ?? [];
    const todas = obterTodasHabilidadesClasse(personagem.classe);
    const fila = [
      ...ordemSug,
      ...todas.map((h) => h.id).filter((id) => !ordemSug.includes(id)),
    ];
    let gSkill = 0;
    while (rasc.pontosRestantes > 0 && gSkill < 100) {
      let prog = false;
      for (const hId of fila) {
        if (rasc.pontosRestantes <= 0) break;
        if (incrementarRascunhoHabilidade(personagem, rasc, hId)) prog = true;
      }
      if (!prog) break;
      gSkill += 1;
    }
    aplicarRascunhoHabilidades(personagem, rasc);
  }

  // Evolução automática da 1ª e 2ª classe na simulação
  if (
    personagem.classe === 'aprendiz' &&
    personagem.nivelClasse >= 10 &&
    personagem.pontosHabilidadeLivres === 0
  ) {
    personagem.classe = classeAlvo;
    personagem.nivelClasse = 1;
    personagem.xpClasse = 0;
    personagem.xpClasseProximo = xpNecessariaClasse(1, classeAlvo);
    aplicarPerfilSugeridoClasse(personagem, configBot);
  } else if (
    personagem.classe === classeAlvo &&
    personagem.nivelClasse >= 40 &&
    personagem.pontosHabilidadeLivres === 0
  ) {
    const seg = CAMINHO[classeAlvo]?.segunda[0] as ClasseId | undefined;
    if (seg) {
      personagem.classe = seg;
      personagem.nivelClasse = 1;
      personagem.xpClasse = 0;
      personagem.xpClasseProximo = xpNecessariaClasse(1, seg);
      aplicarPerfilSugeridoClasse(personagem, configBot);
    }
  }
}

function escolherMelhorMapaParaNivel(
  personagem: Personagem,
  estado: EstadoCaca
): void {
  let melhor = MAPAS[0];
  for (const mapa of MAPAS) {
    if (personagem.nivelBase < mapa.nivelMinimo) continue;
    const risco = calcularRiscoMapa(personagem, mapa);
    if (risco !== 'Arriscado') {
      melhor = mapa;
    }
  }
  if (estado.mapaAtualId !== melhor.id) {
    selecionarMapa(personagem, estado, melhor.id);
  }
}

export function simularJornada(
  classeId: ClasseId,
  opcoes?: { maxHoras?: number }
): RelatorioJornada {
  const maxHoras = opcoes?.maxHoras ?? 80;
  const ticksPorHora = Math.floor((3600 * 1000) / DURACAO_TICK_MS);
  const maxTicks = maxHoras * ticksPorHora;

  const personagem = criarPersonagem(`Sim-${classeId}`);
  const estado = criarEstadoCaca();
  estado.modoRapido = true;
  const configBot = criarConfiguracaoBotPadrao();
  configBot.sobrevivencia.pocaoHpPercent = 55;
  configBot.sobrevivencia.pocaoSpPercent = 40;
  configBot.cidade.pesoMaximoPercent = 90;

  const faixas: FaixaRelatorioJornada[] = ROTULOS_FAIXAS.map((faixa) => ({
    faixa,
    horas: 0,
    mortes: 0,
    coroas: 0,
    dropsRaros: 0,
    cartas: 0,
  }));

  distribuirAtributosESkillsBot(personagem, configBot, classeId);
  escolherMelhorMapaParaNivel(personagem, estado);
  definirBotLigado(personagem, estado, configBot, true);

  let ticksTotais = 0;
  let mortesTotal = 0;
  let dropsRarosTotal = 0;
  let cartasTotal = 0;
  let coroasAcumuladas = personagem.coroas;
  let ultimoNivelChecado = 1;
  let agoraMs = 1_700_000_000_000;
  let cartasConhecidas = Object.values(personagem.cartasLivres).reduce(
    (a, b) => a + b,
    0
  );
  let rarosConhecidos = personagem.mochila.filter(
    (i) => i.raridade === 'raro' || i.raridade === 'epico' || i.raridade === 'lendario'
  ).length;

  while (personagem.nivelBase < 99 && ticksTotais < maxTicks) {
    const idxFaixa = faixaParaNivel(personagem.nivelBase);
    const estavaRecuperando = estado.ticksRecuperacaoRestantes > 0;
    const coroasAntes = personagem.coroas;

    agoraMs += DURACAO_TICK_MS;
    ticksTotais += 1;
    processarTickCombate(personagem, estado, configBot, undefined, agoraMs);

    faixas[idxFaixa].horas += 1 / ticksPorHora;

    if (personagem.coroas > coroasAntes) {
      const ganho = personagem.coroas - coroasAntes;
      faixas[idxFaixa].coroas += ganho;
      coroasAcumuladas += ganho;
    }

    if (!estavaRecuperando && estado.ticksRecuperacaoRestantes > 0) {
      mortesTotal += 1;
      faixas[idxFaixa].mortes += 1;
    }
    if (
      estado.ticksRecuperacaoRestantes === 0 &&
      !estado.cacando &&
      !configBot.ligado
    ) {
      definirBotLigado(personagem, estado, configBot, true);
    }

    // A cada 200 ticks (10s), compra poções se precisar, vende lixo e equipa upgrades
    if (ticksTotais % 200 === 0) {
      if (contarItemPorId(personagem, 'pocao-hp-menor') < 5 && personagem.coroas >= 125) {
        comprarItemLoja(personagem, 'pocao-hp-menor', 5);
      }
      if (contarItemPorId(personagem, 'pocao-sp-menor') < 3 && personagem.coroas >= 90) {
        comprarItemLoja(personagem, 'pocao-sp-menor', 3);
      }
      if (personagem.mochila.length > 20) {
        venderTodosMateriais(personagem);
      }
      for (const item of [...personagem.mochila]) {
        if (item.categoria === 'equipamento') {
          equiparItem(personagem, item.uid);
        }
      }
    }

    // Ao subir nível ou a cada 1200 ticks (1 min), distribui pontos e atualiza mapa
    if (personagem.nivelBase !== ultimoNivelChecado || ticksTotais % 1200 === 0) {
      ultimoNivelChecado = personagem.nivelBase;
      distribuirAtributosESkillsBot(personagem, configBot, classeId);
      escolherMelhorMapaParaNivel(personagem, estado);

      const cartasAgora = Object.values(personagem.cartasLivres).reduce(
        (a, b) => a + b,
        0
      );
      if (cartasAgora > cartasConhecidas) {
        const diffC = cartasAgora - cartasConhecidas;
        cartasConhecidas = cartasAgora;
        cartasTotal += diffC;
        faixas[idxFaixa].cartas += diffC;
      }

      const rarosAgora = personagem.mochila.filter(
        (i) => i.raridade === 'raro' || i.raridade === 'epico' || i.raridade === 'lendario'
      ).length;
      if (rarosAgora > rarosConhecidos) {
        const diffR = rarosAgora - rarosConhecidos;
        rarosConhecidos = rarosAgora;
        dropsRarosTotal += diffR;
        faixas[idxFaixa].dropsRaros += diffR;
      }
    }
  }

  for (const f of faixas) {
    f.horas = Math.round(f.horas * 100) / 100;
  }

  return {
    classeId,
    classeNome: CATALOGO_CLASSES[classeId].nome,
    horasTotal: Math.round((ticksTotais / ticksPorHora) * 100) / 100,
    mortesTotal,
    coroasTotal: coroasAcumuladas,
    dropsRarosTotal,
    cartasTotal,
    nivelFinal: personagem.nivelBase,
    faixas,
  };
}

export function simularTodasClasses(
  opcoes?: { maxHoras?: number }
): RelatorioJornada[] {
  return CLASSES_PRIMEIRA_SIMULACAO.map((c) => simularJornada(c, opcoes));
}
