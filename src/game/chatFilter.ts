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
