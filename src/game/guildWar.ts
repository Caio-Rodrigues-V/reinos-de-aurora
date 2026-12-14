import { validarDanoChefeMundo } from './worldBoss';
import type { Personagem } from './types';

export interface CristalGuerra {
  id: string;
  nome: string;
  hpAtual: number;
  hpMax: number;
  danoPorGuilda: Record<string, number>;
  controladoPorGuildaId: string | null;
}

export interface EstadoGuerraGuildas {
  semanaIso: string;
  inscritas: string[];
  cristais: CristalGuerra[];
  pontosPorGuilda: Record<string, number>;
  vencedoraSemanaId: string | null;
}

export function criarGuerraGuildasPadrao(semanaIso: string): EstadoGuerraGuildas {
  const nomes = [
    'Cristal Norte',
    'Cristal Leste',
    'Cristal Central',
    'Cristal Oeste',
    'Cristal Sul',
  ];
  return {
    semanaIso,
    inscritas: [],
    cristais: nomes.map((nome, idx) => ({
      id: `cristal-${idx + 1}`,
      nome,
      hpAtual: 500_000,
      hpMax: 500_000,
      danoPorGuilda: {},
      controladoPorGuildaId: null,
    })),
    pontosPorGuilda: {},
    vencedoraSemanaId: null,
  };
}

export function horarioGuerraGuildasBrt(agoraMs = Date.now()): {
  emGuerra: boolean;
  podeInscrever: boolean;
} {
  const br = new Date(agoraMs - 3 * 3600_000);
  const dia = br.getUTCDay(); // 5 = sexta, 6 = sábado
  const hora = br.getUTCHours();
  const emGuerra = dia === 6 && hora >= 20 && hora < 21;
  const podeInscrever = dia !== 6 || hora < 20;
  return { emGuerra, podeInscrever };
}

export function inscreverGuildaGuerra(
  guerra: EstadoGuerraGuildas,
  guildaId: string,
  nivelGuilda: number,
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  if (nivelGuilda < 3) {
    return { sucesso: false, mensagem: 'Guilda precisa ser nível 3+ para se inscrever.' };
  }
  const { podeInscrever } = horarioGuerraGuildasBrt(agoraMs);
  if (!podeInscrever) {
    return { sucesso: false, mensagem: 'Inscrições encerradas durante a guerra.' };
  }
  if (!guerra.inscritas.includes(guildaId)) {
    guerra.inscritas.push(guildaId);
  }
  return { sucesso: true, mensagem: 'Guilda inscrita na Guerra de Fortaleza!' };
}

export function registrarDanoCristal(
  guerra: EstadoGuerraGuildas,
  cristalId: string,
  guildaId: string,
  personagem: Personagem,
  danoReportado: number
): number {
  const cristal = guerra.cristais.find((c) => c.id === cristalId);
  if (!cristal) return 0;
  const dano = validarDanoChefeMundo(personagem, danoReportado);
  cristal.danoPorGuilda[guildaId] = (cristal.danoPorGuilda[guildaId] ?? 0) + dano;
  cristal.hpAtual = Math.max(0, cristal.hpAtual - dano);

  let liderId: string | null = null;
  let maior = 0;
  for (const [gId, tot] of Object.entries(cristal.danoPorGuilda)) {
    if (tot > maior) {
      maior = tot;
      liderId = gId;
    }
  }
  cristal.controladoPorGuildaId = liderId;
  return dano;
}

export function contabilizarMinutoGuerra(guerra: EstadoGuerraGuildas): void {
  for (const c of guerra.cristais) {
    if (c.controladoPorGuildaId) {
      guerra.pontosPorGuilda[c.controladoPorGuildaId] =
        (guerra.pontosPorGuilda[c.controladoPorGuildaId] ?? 0) + 10;
    }
  }
  let venc: string | null = null;
  let maxPts = 0;
  for (const [gId, pts] of Object.entries(guerra.pontosPorGuilda)) {
    if (pts > maxPts) {
      maxPts = pts;
      venc = gId;
    }
  }
  guerra.vencedoraSemanaId = venc;
}
