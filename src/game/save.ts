import {
  calcularTaxaUltimos10Min,
  criarEstadoAnalise,
  type EstadoAnalise,
} from './analytics';
import { criarConfiguracaoBotPadrao, type ConfiguracaoBot } from './bot';
import { criarPersonagem, ganharXpBase, ganharXpClasse } from './character';
import { criarEstadoCaca, type EstadoCaca } from './combat';
import type { EstadoQuadroContratos } from './contracts';
import type { EstadoLoginDiario } from './dailyLogin';
import { xpNecessariaBase, xpNecessariaClasse } from './data/attributes';
import { buscarMapaPorId } from './data/maps';
import type { TrilhaMissao } from './missions';
import type { EstadoMasmorras } from './data/dungeons';
import { criarEstadoMasmorrasPadrao } from './dungeons';
import { criarEstadoRaidePadrao, type EstadoRaideSemanal } from './raids';
import type { MensagemCorreio } from './mailbox';
import {
  processarFilaCraft,
  type ItemFilaCraft,
} from './crafting';
import {
  criarEstadoMissoesDoDiaPadrao,
  type EstadoMissoesDoDia,
} from './dailyTasks';
import {
  criarEstadoBaseGuildaPadrao,
  type EstadoBaseGuilda,
} from './guildBase';
import {
  criarEstadoProfissoesPadrao,
  type EstadoProfissoes,
} from './professions';
import {
  criarEstadoSazonalPadrao,
  type EstadoSazonalJogador,
} from './seasonalEvents';
import { criarEstadoTorrePadrao, type EstadoTorre } from './tower';
import type { ItemNaMochila, Personagem } from './types';

export const SAVE_VERSION = 2;

export interface EstadoModoDormir {
  ativo: boolean;
  mapaId: string;
  mapaNome: string;
  inicioMs: number;
  taxaXpBaseHora: number;
  taxaXpClasseHora: number;
}

export interface ResumoModoDormir {
  mapaNome: string;
  duracaoMinutos: number;
  limiteHoras: number;
  xpBaseGanho: number;
  xpClasseGanho: number;
  niveisBaseGanhos: number;
  niveisClasseGanhos: number;
}

export interface SaveJogo {
  version: number;
  salvoEmMs: number;
  isVip: boolean;
  vipExpiresAtMs: number | null;
  armazem: ItemNaMochila[];
  personagem: Personagem;
  estadoCaca: EstadoCaca;
  configBot: ConfiguracaoBot;
  analise: EstadoAnalise;
  modoDormir: EstadoModoDormir | null;
  diarioAbates: Record<string, number>;
  chefesDerrotados?: Record<string, number>;
  quadroContratos?: EstadoQuadroContratos;
  atalhosSkills?: (string | null)[];
  tutorialPasso?: number | null;
  loginDiario?: EstadoLoginDiario;
  trilhaMissao: TrilhaMissao | null;
  missoesConcluidas: string[];
  torre?: EstadoTorre;
  masmorras?: EstadoMasmorras;
  raideSemanal?: EstadoRaideSemanal;
  correio?: MensagemCorreio[];
  missoesDoDia?: EstadoMissoesDoDia;
  conquistasDesbloqueadas?: string[];
  baseGuilda?: EstadoBaseGuilda;
  profissoes?: EstadoProfissoes;
  receitasConhecidas?: string[];
  filaCraft?: ItemFilaCraft[];
  palavrasRunicasDescobertas?: string[];
  sazonal?: EstadoSazonalJogador;
}

export function criarSavePadrao(agoraMs = Date.now()): SaveJogo {
  return {
    version: SAVE_VERSION,
    salvoEmMs: agoraMs,
    isVip: false,
    vipExpiresAtMs: null,
    armazem: [],
    personagem: criarPersonagem('Viajante'),
    estadoCaca: criarEstadoCaca(),
    configBot: criarConfiguracaoBotPadrao(),
    analise: criarEstadoAnalise(),
    modoDormir: null,
    diarioAbates: {},
    chefesDerrotados: {},
    atalhosSkills: Array(9).fill(null),
    tutorialPasso: 0,
    trilhaMissao: null,
    missoesConcluidas: [],
    torre: criarEstadoTorrePadrao(agoraMs),
    masmorras: criarEstadoMasmorrasPadrao(agoraMs),
    raideSemanal: criarEstadoRaidePadrao(agoraMs),
    correio: [],
    missoesDoDia: criarEstadoMissoesDoDiaPadrao(agoraMs),
    conquistasDesbloqueadas: [],
    baseGuilda: criarEstadoBaseGuildaPadrao(),
    profissoes: criarEstadoProfissoesPadrao(),
    receitasConhecidas: [],
    filaCraft: [],
    palavrasRunicasDescobertas: [],
    sazonal: criarEstadoSazonalPadrao(),
  };
}

export function migrarSave(bruto: unknown): SaveJogo | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const obj = bruto as Partial<SaveJogo>;
  if (typeof obj.version !== 'number') return null;
  if (!obj.personagem || !obj.estadoCaca || !obj.configBot) return null;

  const personagem = obj.personagem;
  personagem.cartasLivres = personagem.cartasLivres ?? {};
  personagem.albumCartas = personagem.albumCartas ?? {};
  personagem.abatesSemCarta = personagem.abatesSemCarta ?? {};
  personagem.renascimentos = personagem.renascimentos ?? 0;
  personagem.almasEstelares = personagem.almasEstelares ?? 0;
  personagem.transcendido = Boolean(personagem.transcendido);
  personagem.xpBaseProximo = xpNecessariaBase(personagem.nivelBase);
  personagem.xpClasseProximo = xpNecessariaClasse(
    personagem.nivelClasse,
    personagem.classe
  );
  personagem.xpBase = Math.min(
    personagem.xpBase ?? 0,
    Math.max(0, personagem.xpBaseProximo - 1)
  );
  personagem.xpClasse = Math.min(
    personagem.xpClasse ?? 0,
    Math.max(0, personagem.xpClasseProximo - 1)
  );
  personagem.selosCaca = personagem.selosCaca ?? 0;
  personagem.titulo = personagem.titulo ?? null;
  personagem.buffsTemporarios = personagem.buffsTemporarios ?? {};

  const normalizarItem = (it: ItemNaMochila | null | undefined) => {
    if (!it) return;
    it.slotsRuna = it.slotsRuna ?? 0;
    it.runas = Array.isArray(it.runas) ? it.runas : [];
  };
  for (const it of personagem.mochila ?? []) normalizarItem(it);
  for (const eq of Object.values(personagem.equipamentos ?? {})) normalizarItem(eq);
  for (const ar of obj.armazem ?? []) normalizarItem(ar);

  const vipExpiresAtMs =
    typeof obj.vipExpiresAtMs === 'number' ? obj.vipExpiresAtMs : null;
  const isVipAtivo =
    vipExpiresAtMs !== null ? vipExpiresAtMs > Date.now() : Boolean(obj.isVip);

  const estadoCaca = obj.estadoCaca;
  estadoCaca.abatesPorMapa = estadoCaca.abatesPorMapa ?? {};
  estadoCaca.avisoChefe = estadoCaca.avisoChefe ?? null;
  estadoCaca.chefesDerrotados =
    estadoCaca.chefesDerrotados ?? obj.chefesDerrotados ?? {};
  const atalhos = Array.isArray(obj.atalhosSkills)
    ? [...obj.atalhosSkills.slice(0, 9)]
    : [];
  while (atalhos.length < 9) atalhos.push(null);
  obj.atalhosSkills = atalhos;
  estadoCaca.jogadorAnteriorX =
    estadoCaca.jogadorAnteriorX ?? estadoCaca.jogadorX ?? 512;
  estadoCaca.jogadorAnteriorY =
    estadoCaca.jogadorAnteriorY ?? estadoCaca.jogadorY ?? 320;
  estadoCaca.caminhoJogador = Array.isArray(estadoCaca.caminhoJogador)
    ? estadoCaca.caminhoJogador
    : [];
  estadoCaca.acumuladorMovJogadorMs = estadoCaca.acumuladorMovJogadorMs ?? 0;
  estadoCaca.velocidadeJogadorMsPorCelula =
    estadoCaca.velocidadeJogadorMsPorCelula ?? 150;

  for (const m of estadoCaca.monstrosNoMapa ?? []) {
    m.anteriorX = m.anteriorX ?? m.x;
    m.anteriorY = m.anteriorY ?? m.y;
    m.caminho = Array.isArray(m.caminho) ? m.caminho : [];
    m.acumuladorMovMs = m.acumuladorMovMs ?? 0;
    m.ticksAteVagar = m.ticksAteVagar ?? 20;
  }

  for (const l of estadoCaca.lootsNoChao ?? []) {
    l.raridade = l.raridade ?? 'comum';
    l.origemX = l.origemX ?? l.x;
    l.origemY = l.origemY ?? l.y;
    l.criadoTick = l.criadoTick ?? estadoCaca.tickAtual ?? 0;
  }

  return {
    version: SAVE_VERSION,
    salvoEmMs: typeof obj.salvoEmMs === 'number' ? obj.salvoEmMs : Date.now(),
    isVip: isVipAtivo,
    vipExpiresAtMs,
    armazem: Array.isArray(obj.armazem) ? obj.armazem : [],
    personagem,
    estadoCaca,
    configBot: obj.configBot,
    analise: obj.analise ?? criarEstadoAnalise(),
    modoDormir: obj.modoDormir ?? null,
    diarioAbates: obj.diarioAbates ?? {},
    trilhaMissao: obj.trilhaMissao ?? null,
    torre: obj.torre ?? criarEstadoTorrePadrao(),
    missoesConcluidas: obj.missoesConcluidas ?? [],
    profissoes: (() => {
      const baseProf = criarEstadoProfissoesPadrao();
      const atual = obj.profissoes;
      if (!atual) return baseProf;
      return {
        niveis: { ...baseProf.niveis, ...(atual.niveis ?? {}) },
        comidaAtiva: atual.comidaAtiva ?? null,
      };
    })(),
    receitasConhecidas: Array.isArray(obj.receitasConhecidas)
      ? obj.receitasConhecidas
      : [],
    filaCraft: Array.isArray(obj.filaCraft) ? obj.filaCraft : [],
    palavrasRunicasDescobertas: Array.isArray(obj.palavrasRunicasDescobertas)
      ? obj.palavrasRunicasDescobertas
      : [],
  };
}

export function acionarModoDormir(
  save: SaveJogo,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  if (save.estadoCaca.emCidade || !save.estadoCaca.cacando) {
    return {
      sucesso: false,
      mensagem: 'Você precisa estar caçando em um mapa para acionar Dormir.',
    };
  }

  const mapa = buscarMapaPorId(save.estadoCaca.mapaAtualId);
  const taxas = calcularTaxaUltimos10Min(save.analise, agoraMs);

  save.modoDormir = {
    ativo: true,
    mapaId: mapa.id,
    mapaNome: mapa.nome,
    inicioMs: agoraMs,
    taxaXpBaseHora: taxas.xpBaseHora,
    taxaXpClasseHora: taxas.xpClasseHora,
  };

  // Pausa o combate ativo ao entrar em modo dormir
  save.configBot.ligado = false;
  save.estadoCaca.cacando = false;
  save.estadoCaca.acaoAtualBot = `Dormindo em ${mapa.nome}`;

  return {
    sucesso: true,
    mensagem: `Modo Dormir ativado em ${mapa.nome} (70% da XP/h medida).`,
  };
}

export function finalizarModoDormirSeAtivo(
  save: SaveJogo,
  agoraMs = Date.now()
): ResumoModoDormir | null {
  const dormir = save.modoDormir;
  if (!dormir || !dormir.ativo) return null;

  const limiteHoras = save.isVip ? 8 : 4;
  const limiteMs = limiteHoras * 3600 * 1000;
  const decorridoMs = Math.max(0, Math.min(limiteMs, agoraMs - dormir.inicioMs));
  const horas = decorridoMs / 3600000;

  // Regra: 70% da XP/h medida nos últimos 10 minutos, só XP (sem Coroas nem drops)
  const xpBaseGanho = Math.floor(dormir.taxaXpBaseHora * 0.7 * horas);
  const xpClasseGanho = Math.floor(dormir.taxaXpClasseHora * 0.7 * horas);

  const niveisBaseGanhos = ganharXpBase(save.personagem, xpBaseGanho);
  const niveisClasseGanhos = ganharXpClasse(save.personagem, xpClasseGanho);

  if (save.filaCraft && save.filaCraft.length > 0) {
    if (!save.profissoes) save.profissoes = criarEstadoProfissoesPadrao();
    processarFilaCraft(save.personagem, save.profissoes, save.filaCraft, agoraMs);
  }

  save.modoDormir = null;
  save.estadoCaca.emCidade = true;
  save.estadoCaca.cacando = false;
  save.estadoCaca.acaoAtualBot = 'Acordou na cidade';

  return {
    mapaNome: dormir.mapaNome,
    duracaoMinutos: Math.round((decorridoMs / 60000) * 10) / 10,
    limiteHoras,
    xpBaseGanho,
    xpClasseGanho,
    niveisBaseGanhos,
    niveisClasseGanhos,
  };
}
