export type TipoEventoMundo =
  | 'xp_dobro'
  | 'chuva_coroas'
  | 'invasao_mundo'
  | 'caca_tesouro';

export interface EventoMundoAtivo {
  id: string;
  tipo: TipoEventoMundo;
  titulo: string;
  inicioMs: number;
  fimMs: number;
  parametros?: {
    xpMult?: number;
    coroasMult?: number;
    dropMult?: number;
  };
}

export interface RatesGlobais {
  xpMult: number;
  coroasMult: number;
  dropMult: number;
}

export const RATES_BASE: RatesGlobais = {
  xpMult: 1,
  coroasMult: 1,
  dropMult: 1,
};

let eventoMundoAtual: EventoMundoAtivo | null = null;

export function definirEventoMundoAtual(ev: EventoMundoAtivo | null): void {
  eventoMundoAtual = ev;
}

export function obterEventoMundoAtual(agoraMs = Date.now()): EventoMundoAtivo | null {
  if (!eventoMundoAtual) return null;
  if (agoraMs < eventoMundoAtual.inicioMs || agoraMs > eventoMundoAtual.fimMs) {
    return null;
  }
  return eventoMundoAtual;
}

export function obterRatesAtuais(agoraMs = Date.now()): RatesGlobais {
  const ev = obterEventoMundoAtual(agoraMs);
  if (!ev) return { ...RATES_BASE };
  if (ev.tipo === 'xp_dobro') {
    return { ...RATES_BASE, xpMult: ev.parametros?.xpMult ?? 2 };
  }
  if (ev.tipo === 'chuva_coroas') {
    return { ...RATES_BASE, coroasMult: ev.parametros?.coroasMult ?? 2 };
  }
  return {
    xpMult: ev.parametros?.xpMult ?? 1,
    coroasMult: ev.parametros?.coroasMult ?? 1,
    dropMult: ev.parametros?.dropMult ?? 1,
  };
}
