export type CanalChat =
  | 'global'
  | 'comercio'
  | 'cla'
  | 'grupo'
  | 'sussurro'
  | 'tudo';

export type ComandoChatParsed =
  | { tipo: 'sussurro'; nick: string; mensagem: string }
  | { tipo: 'responder'; mensagem: string }
  | { tipo: 'guilda'; mensagem: string }
  | { tipo: 'grupo'; mensagem: string }
  | { tipo: 'convidar'; nick: string }
  | { tipo: 'ignorar'; nick: string }
  | { tipo: 'normal'; mensagem: string };

export function parsearComandoChat(raw: string): ComandoChatParsed {
  const txt = raw.trim();
  if (txt.startsWith('/w ')) {
    const rest = txt.slice(3).trim();
    const sp = rest.indexOf(' ');
    if (sp > 0) {
      return {
        tipo: 'sussurro',
        nick: rest.slice(0, sp),
        mensagem: rest.slice(sp + 1).trim(),
      };
    }
  }
  if (txt.startsWith('/r ')) {
    return { tipo: 'responder', mensagem: txt.slice(3).trim() };
  }
  if (txt.startsWith('/g ')) {
    return { tipo: 'guilda', mensagem: txt.slice(3).trim() };
  }
  if (txt.startsWith('/p ')) {
    return { tipo: 'grupo', mensagem: txt.slice(3).trim() };
  }
  if (txt.startsWith('/convidar ')) {
    return { tipo: 'convidar', nick: txt.slice(10).trim() };
  }
  if (txt.startsWith('/ignorar ')) {
    return { tipo: 'ignorar', nick: txt.slice(9).trim() };
  }
  return { tipo: 'normal', mensagem: txt };
}

export function validarMensagemChat(
  canal: CanalChat,
  texto: string,
  ultimoEnvioMs: number,
  ultimaMensagem: string,
  agoraMs = Date.now()
): { permitido: boolean; mensagemLimpa: string; motivo?: string } {
  const limpo = texto.trim();
  if (!limpo) {
    return { permitido: false, mensagemLimpa: '', motivo: 'Mensagem vazia.' };
  }
  if (agoraMs - ultimoEnvioMs < 2000) {
    return {
      permitido: false,
      mensagemLimpa: '',
      motivo: 'Aguarde 2 segundos entre mensagens.',
    };
  }
  if (limpo === ultimaMensagem) {
    return {
      permitido: false,
      mensagemLimpa: '',
      motivo: 'Mensagem repetida bloqueada.',
    };
  }
  const temLink = /(https?:\/\/|www\.)/i.test(limpo);
  if (temLink && canal !== 'comercio') {
    return {
      permitido: false,
      mensagemLimpa: '',
      motivo: 'Links só são permitidos no canal Comércio.',
    };
  }
  return {
    permitido: true,
    mensagemLimpa: filtrarPalavroes(limpo),
  };
}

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
