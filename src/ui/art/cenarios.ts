const cacheCenarios = new Map<string, HTMLImageElement | null>();
const falhosCenarios = new Set<string>();
let callbackAoCarregarCenario: (() => void) | undefined;

export function definirCallbackCenario(cb?: () => void): void {
  callbackAoCarregarCenario = cb;
}

export function obterUrlCenarioMapa(id: string): string {
  return `${import.meta.env.BASE_URL}assets/mapas/${id}.webp`;
}

/**
 * Carrega public/assets/mapas/<id>.webp sob demanda com cache.
 * Retorna null enquanto carrega ou se o arquivo não existir (fallback para Ninja).
 */
export function carregarCenarioMapa(id: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  if (falhosCenarios.has(id)) return null;

  const existente = cacheCenarios.get(id);
  if (existente === null) return null;
  if (existente) {
    return existente.complete && existente.naturalWidth > 0 ? existente : null;
  }

  const img = new Image();
  img.onload = () => {
    callbackAoCarregarCenario?.();
  };
  img.onerror = () => {
    falhosCenarios.add(id);
    cacheCenarios.set(id, null);
  };
  img.src = obterUrlCenarioMapa(id);
  cacheCenarios.set(id, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}
