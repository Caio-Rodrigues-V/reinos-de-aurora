import { adicionarItemMochila } from './inventory';
import { obterSemanaBrasiliaIso } from './raids';
import { rngInteiro } from './rng';
import type { Personagem } from './types';

export type TipoTarefaAtividade =
  | 'abater_150'
  | 'usar_30_skills'
  | 'refinar_1'
  | 'vender_mercado'
  | 'completar_masmorra'
  | 'entrar_torre'
  | 'alimentar_mascote'
  | 'derrotar_3_chefes'
  | 'raide_1'
  | 'contratos_10'
  | 'subir_5_niveis';

export interface TarefaAtividade {
  id: string;
  tipo: TipoTarefaAtividade;
  titulo: string;
  progresso: number;
  meta: number;
  pontos: number;
  concluida: boolean;
}

export interface EstadoMissoesDoDia {
  dataDia: string;
  semanaIso: string;
  diarias: TarefaAtividade[];
  semanais: TarefaAtividade[];
  bausDiariosResgatados: number[]; // 20, 40, 60, 80, 100
  bauSemanalResgatado: boolean;
}

export const MARCOS_BAU_DIARIO = [20, 40, 60, 80, 100] as const;

const POOL_DIARIAS: Array<{
  tipo: TipoTarefaAtividade;
  titulo: string;
  meta: number;
}> = [
  { tipo: 'abater_150', titulo: 'Abater 150 monstros', meta: 150 },
  { tipo: 'usar_30_skills', titulo: 'Usar 30 habilidades', meta: 30 },
  { tipo: 'refinar_1', titulo: 'Refinar 1 equipamento', meta: 1 },
  { tipo: 'vender_mercado', titulo: 'Anunciar/vender 1 item no mercado', meta: 1 },
  { tipo: 'completar_masmorra', titulo: 'Completar 1 masmorra de farm', meta: 1 },
  { tipo: 'entrar_torre', titulo: 'Entrar na Torre Infinita', meta: 1 },
  { tipo: 'alimentar_mascote', titulo: 'Alimentar ou capturar um mascote', meta: 1 },
];

const POOL_SEMANAIS: Array<{
  tipo: TipoTarefaAtividade;
  titulo: string;
  meta: number;
}> = [
  { tipo: 'derrotar_3_chefes', titulo: 'Derrotar 3 chefes de mapa', meta: 3 },
  { tipo: 'raide_1', titulo: 'Concluir a raide semanal 1 vez', meta: 1 },
  { tipo: 'contratos_10', titulo: 'Entregar 10 contratos de caça', meta: 10 },
  { tipo: 'subir_5_niveis', titulo: 'Subir 5 níveis base', meta: 5 },
];

export function dataBrasiliaIso(agoraMs = Date.now()): string {
  return new Date(agoraMs - 3 * 3600_000).toISOString().slice(0, 10);
}

function hashTexto(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function criarEstadoMissoesDoDiaPadrao(
  agoraMs = Date.now()
): EstadoMissoesDoDia {
  const estado: EstadoMissoesDoDia = {
    dataDia: '',
    semanaIso: '',
    diarias: [],
    semanais: [],
    bausDiariosResgatados: [],
    bauSemanalResgatado: false,
  };
  garantirMissoesDoDia(estado, agoraMs);
  return estado;
}

export function garantirMissoesDoDia(
  estado: EstadoMissoesDoDia,
  agoraMs = Date.now()
): void {
  const hoje = dataBrasiliaIso(agoraMs);
  const semana = obterSemanaBrasiliaIso(agoraMs);

  if (estado.dataDia !== hoje || estado.diarias.length === 0) {
    estado.dataDia = hoje;
    estado.bausDiariosResgatados = [];
    const pool = [...POOL_DIARIAS];
    let seed = hashTexto(`diarias:${hoje}`);
    const escolhidas: TarefaAtividade[] = [];
    while (escolhidas.length < 5 && pool.length > 0) {
      const r = rngInteiro(seed, 0, pool.length - 1);
      seed = r.proximaSeed;
      const item = pool.splice(r.valor, 1)[0];
      escolhidas.push({
        id: `d-${hoje}-${item.tipo}`,
        tipo: item.tipo,
        titulo: item.titulo,
        progresso: 0,
        meta: item.meta,
        pontos: 20,
        concluida: false,
      });
    }
    estado.diarias = escolhidas;
  }

  if (estado.semanaIso !== semana || estado.semanais.length === 0) {
    estado.semanaIso = semana;
    estado.bauSemanalResgatado = false;
    estado.semanais = POOL_SEMANAIS.map((s) => ({
      id: `s-${semana}-${s.tipo}`,
      tipo: s.tipo,
      titulo: s.titulo,
      progresso: 0,
      meta: s.meta,
      pontos: 25,
      concluida: false,
    }));
  }
}

export function registrarProgressoTarefa(
  estado: EstadoMissoesDoDia | undefined,
  tipo: TipoTarefaAtividade,
  delta = 1
): string[] {
  if (!estado || delta <= 0) return [];
  const recemConcluidas: string[] = [];
  for (const lista of [estado.diarias, estado.semanais]) {
    for (const t of lista) {
      if (t.tipo !== tipo || t.concluida) continue;
      t.progresso = Math.min(t.meta, t.progresso + delta);
      if (t.progresso >= t.meta) {
        t.concluida = true;
        recemConcluidas.push(t.titulo);
      }
    }
  }
  return recemConcluidas;
}

export function pontosAtividadeDiaria(estado: EstadoMissoesDoDia): number {
  return estado.diarias.reduce((acc, t) => acc + (t.concluida ? t.pontos : 0), 0);
}

export function pontosAtividadeSemanal(estado: EstadoMissoesDoDia): number {
  return estado.semanais.reduce((acc, t) => acc + (t.concluida ? t.pontos : 0), 0);
}

export function temBauParaAbrir(estado?: EstadoMissoesDoDia): boolean {
  if (!estado) return false;
  const ptsD = pontosAtividadeDiaria(estado);
  for (const m of MARCOS_BAU_DIARIO) {
    if (ptsD >= m && !estado.bausDiariosResgatados.includes(m)) return true;
  }
  const ptsS = pontosAtividadeSemanal(estado);
  if (ptsS >= 100 && !estado.bauSemanalResgatado) return true;
  return false;
}

export function resgatarBauDiario(
  personagem: Personagem,
  estado: EstadoMissoesDoDia,
  marco: number
): { sucesso: boolean; mensagem: string } {
  if (!MARCOS_BAU_DIARIO.includes(marco as (typeof MARCOS_BAU_DIARIO)[number])) {
    return { sucesso: false, mensagem: 'Marco inválido.' };
  }
  if (estado.bausDiariosResgatados.includes(marco)) {
    return { sucesso: false, mensagem: 'Baú já resgatado hoje.' };
  }
  if (pontosAtividadeDiaria(estado) < marco) {
    return { sucesso: false, mensagem: `Requer ${marco} pontos de atividade.` };
  }

  estado.bausDiariosResgatados.push(marco);
  if (marco === 20) {
    personagem.coroas += 300;
    return { sucesso: true, mensagem: 'Baú 20 pts: +300 Coroas!' };
  }
  if (marco === 40) {
    personagem.selosCaca = (personagem.selosCaca ?? 0) + 2;
    return { sucesso: true, mensagem: 'Baú 40 pts: +2 Selos de Caça!' };
  }
  if (marco === 60) {
    personagem.coroas += 800;
    personagem.buffsTemporarios = {
      ...(personagem.buffsTemporarios ?? {}),
      xpAteMs: Math.max(personagem.buffsTemporarios?.xpAteMs ?? 0, Date.now() + 30 * 60_000),
    };
    return { sucesso: true, mensagem: 'Baú 60 pts: +800 Coroas e +50% XP (30 min)!' };
  }
  if (marco === 80) {
    personagem.selosCaca = (personagem.selosCaca ?? 0) + 3;
    adicionarItemMochila(personagem, 'minerio-forja', 2);
    return { sucesso: true, mensagem: 'Baú 80 pts: +3 Selos e 2x Minério de Forja!' };
  }
  personagem.coroas += 1500;
  personagem.selosCaca = (personagem.selosCaca ?? 0) + 5;
  adicionarItemMochila(personagem, 'minerio-brilhante', 1);
  return {
    sucesso: true,
    mensagem: 'Baú 100 pts: +1.500 Coroas, +5 Selos e 1x Minério Brilhante!',
  };
}

export function resgatarBauSemanal(
  personagem: Personagem,
  estado: EstadoMissoesDoDia
): { sucesso: boolean; mensagem: string } {
  if (estado.bauSemanalResgatado) {
    return { sucesso: false, mensagem: 'Baú semanal já resgatado.' };
  }
  if (pontosAtividadeSemanal(estado) < 100) {
    return { sucesso: false, mensagem: 'Complete todas as 4 tarefas semanais.' };
  }
  estado.bauSemanalResgatado = true;
  personagem.coroas += 5000;
  personagem.selosCaca = (personagem.selosCaca ?? 0) + 15;
  adicionarItemMochila(personagem, 'minerio-brilhante', 2);
  return {
    sucesso: true,
    mensagem: 'Baú Semanal: +5.000 Coroas, +15 Selos e 2x Minério Brilhante!',
  };
}
