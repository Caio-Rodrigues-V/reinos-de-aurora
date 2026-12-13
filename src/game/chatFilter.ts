export type CanalChat = 'global' | 'comercio' | 'cla' | 'grupo';

export const MAX_MEMBROS_GRUPO = 6;
export const DIFERENCA_MAX_NIVEL_GRUPO = 15;
export const LIMITE_MENSAGENS_POR_MINUTO = 6;

const PALAVRAS_BLOQUEADAS = [
  'idiota',
  'otario',
  'otário',
  'desgraca',
  'desgraça',
  'merda',
  'porra',
  'caralho',
  'fdp',
  'bosta',
  'lixo',
];

export const NOMES_RESERVADOS = [
  'admin',
  'gm',
  'moderador',
  'mod',
  'suporte',
  'reinos',
  'aurora',
  'sistema',
  'staff',
  'dev',
];

export function validarNick(nickRaw: string): {
  valido: boolean;
  nickLimpo: string;
  motivo?: string;
} {
  if (nickRaw !== nickRaw.trim()) {
    return {
      valido: false,
      nickLimpo: nickRaw.trim(),
      motivo: 'Não pode começar nem terminar com espaço.',
    };
  }
  const nick = nickRaw;
  if (nick.length < 3 || nick.length > 16) {
    return {
      valido: false,
      nickLimpo: nick,
      motivo: 'Use entre 3 e 16 caracteres.',
    };
  }
  if (/ {2,}/.test(nick)) {
    return {
      valido: false,
      nickLimpo: nick,
      motivo: 'Use apenas espaço único entre palavras.',
    };
  }
  if (!/^[a-zA-ZÀ-ÿ0-9_ ]+$/.test(nick)) {
    return {
      valido: false,
      nickLimpo: nick,
      motivo: 'Use apenas letras, números, _ e espaço único.',
    };
  }
  const lower = nick.toLowerCase();
  if (NOMES_RESERVADOS.some((r) => lower === r || lower.includes(`${r}_`) || lower.startsWith(`${r} `))) {
    return {
      valido: false,
      nickLimpo: nick,
      motivo: 'Nome reservado pela administração.',
    };
  }
  if (filtrarPalavroes(nick) !== nick) {
    return {
      valido: false,
      nickLimpo: nick,
      motivo: 'Nome contém palavra bloqueada.',
    };
  }
  return { valido: true, nickLimpo: nick };
}

export function gerarSugestoesNick(nickBase: string): string[] {
  const limpo = nickBase
    .trim()
    .replace(/[^a-zA-ZÀ-ÿ0-9_]/g, '')
    .slice(0, 12) || 'Aventureiro';
  return [`${limpo}_01`, `${limpo}_BR`, `${limpo.slice(0, 10)}_77`];
}

export function filtrarPalavroes(texto: string): string {
  let resultado = texto;
  for (const palavra of PALAVRAS_BLOQUEADAS) {
    const regex = new RegExp(`\\b${palavra}\\b`, 'gi');
    resultado = resultado.replace(regex, '***');
  }
  return resultado;
}

export function verificarLimiteChat(
  timestampsEnvioMs: number[],
  agoraMs = Date.now()
): { permitido: boolean; restantes: number; proximosTimestamps: number[] } {
  const corte = agoraMs - 60000;
  const recentes = timestampsEnvioMs.filter((t) => t > corte);
  const permitido = recentes.length < LIMITE_MENSAGENS_POR_MINUTO;
  return {
    permitido,
    restantes: Math.max(0, LIMITE_MENSAGENS_POR_MINUTO - recentes.length),
    proximosTimestamps: permitido ? [...recentes, agoraMs] : recentes,
  };
}

export function podeDividirXpGrupo(
  nivelA: number,
  nivelB: number
): boolean {
  return Math.abs(nivelA - nivelB) <= DIFERENCA_MAX_NIVEL_GRUPO;
}
