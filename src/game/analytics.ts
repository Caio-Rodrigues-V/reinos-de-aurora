export interface AmostraXp {
  timestampMs: number;
  xpBase: number;
  xpClasse: number;
}

export interface SessaoAnalise {
  id: string;
  mapaNome: string;
  inicioMs: number;
  fimMs: number | null;
  xpBase: number;
  xpClasse: number;
  abates: number;
  drops: number;
}

export interface EstadoAnalise {
  sessaoAtual: SessaoAnalise | null;
  sessoesAnteriores: SessaoAnalise[];
  amostras10Min: AmostraXp[];
}

export interface TaxasSessao {
  duracaoMinutos: number;
  xpBaseHora: number;
  xpClasseHora: number;
  abatesHora: number;
  dropsHora: number;
}

const JANELA_10_MIN_MS = 10 * 60 * 1000;

export function criarEstadoAnalise(): EstadoAnalise {
  return {
    sessaoAtual: null,
    sessoesAnteriores: [],
    amostras10Min: [],
  };
}

export function iniciarNovaSessaoAnalise(
  analise: EstadoAnalise,
  mapaNome: string,
  agoraMs: number
): void {
  if (analise.sessaoAtual) {
    encerrarSessaoAnalise(analise, agoraMs);
  }

  analise.sessaoAtual = {
    id: `sessao-${agoraMs}`,
    mapaNome,
    inicioMs: agoraMs,
    fimMs: null,
    xpBase: 0,
    xpClasse: 0,
    abates: 0,
    drops: 0,
  };
  analise.amostras10Min = [];
}

export function encerrarSessaoAnalise(
  analise: EstadoAnalise,
  agoraMs: number
): void {
  if (!analise.sessaoAtual) return;
  analise.sessaoAtual.fimMs = agoraMs;
  analise.sessoesAnteriores.unshift(analise.sessaoAtual);
  if (analise.sessoesAnteriores.length > 2) {
    analise.sessoesAnteriores.length = 2;
  }
  analise.sessaoAtual = null;
}

export function registrarEventoAnalise(
  analise: EstadoAnalise,
  agoraMs: number,
  xpBase: number,
  xpClasse: number,
  abates: number,
  drops: number
): void {
  if (analise.sessaoAtual) {
    analise.sessaoAtual.xpBase += xpBase;
    analise.sessaoAtual.xpClasse += xpClasse;
    analise.sessaoAtual.abates += abates;
    analise.sessaoAtual.drops += drops;
  }

  if (xpBase > 0 || xpClasse > 0) {
    analise.amostras10Min.push({ timestampMs: agoraMs, xpBase, xpClasse });
  }
  podarAmostras10Min(analise, agoraMs);
}

function podarAmostras10Min(analise: EstadoAnalise, agoraMs: number): void {
  const corte = agoraMs - JANELA_10_MIN_MS;
  analise.amostras10Min = analise.amostras10Min.filter(
    (a) => a.timestampMs >= corte
  );
}

export function calcularTaxasSessao(
  sessao: SessaoAnalise,
  agoraMs: number
): TaxasSessao {
  const fim = sessao.fimMs ?? agoraMs;
  const duracaoMs = Math.max(1000, fim - sessao.inicioMs);
  const horas = duracaoMs / 3600000;

  return {
    duracaoMinutos: Math.round((duracaoMs / 60000) * 10) / 10,
    xpBaseHora: Math.round(sessao.xpBase / horas),
    xpClasseHora: Math.round(sessao.xpClasse / horas),
    abatesHora: Math.round(sessao.abates / horas),
    dropsHora: Math.round(sessao.drops / horas),
  };
}

export function calcularTaxaUltimos10Min(
  analise: EstadoAnalise,
  agoraMs: number
): { xpBaseHora: number; xpClasseHora: number } {
  podarAmostras10Min(analise, agoraMs);

  const inicioJanela = analise.sessaoAtual
    ? Math.max(analise.sessaoAtual.inicioMs, agoraMs - JANELA_10_MIN_MS)
    : agoraMs - JANELA_10_MIN_MS;
  const duracaoMs = Math.max(60000, agoraMs - inicioJanela);
  const horas = duracaoMs / 3600000;

  let somaBase = 0;
  let somaClasse = 0;
  for (const a of analise.amostras10Min) {
    somaBase += a.xpBase;
    somaClasse += a.xpClasse;
  }

  if (somaBase === 0 && analise.sessaoAtual) {
    const taxas = calcularTaxasSessao(analise.sessaoAtual, agoraMs);
    return {
      xpBaseHora: taxas.xpBaseHora,
      xpClasseHora: taxas.xpClasseHora,
    };
  }

  return {
    xpBaseHora: Math.round(somaBase / horas),
    xpClasseHora: Math.round(somaClasse / horas),
  };
}
