import col0 from './bosque-nebuloso.json' with { type: 'json' };
import col1 from './campos-de-aurora.json' with { type: 'json' };
import col2 from './catacumbas-esquecidas.json' with { type: 'json' };
import col3 from './cidade-aurora.json' with { type: 'json' };
import col4 from './cidadela-de-vidro.json' with { type: 'json' };
import col5 from './desfiladeiro-da-bruma.json' with { type: 'json' };
import col6 from './dunas-de-ambar.json' with { type: 'json' };
import col7 from './floresta-de-bambu.json' with { type: 'json' };
import col8 from './forja-vulcanica.json' with { type: 'json' };
import col9 from './ilha-das-mares.json' with { type: 'json' };
import col10 from './pantano-de-cinza.json' with { type: 'json' };
import col11 from './pico-estelar.json' with { type: 'json' };
import col12 from './ruinas-de-solis.json' with { type: 'json' };
import col13 from './trono-do-dragao.json' with { type: 'json' };
import col14 from './tundra-gelida.json' with { type: 'json' };

export interface ColisaoMapaDef {
  cols: number;
  rows: number;
  bloqueadas: number[][];
}

const REGISTRO_COLISOES: Record<string, ColisaoMapaDef> = {
  'bosque-nebuloso': col0,
  'campos-de-aurora': col1,
  'catacumbas-esquecidas': col2,
  'cidade-aurora': col3,
  'cidadela-de-vidro': col4,
  'desfiladeiro-da-bruma': col5,
  'dunas-de-ambar': col6,
  'floresta-de-bambu': col7,
  'forja-vulcanica': col8,
  'ilha-das-mares': col9,
  'pantano-de-cinza': col10,
  'pico-estelar': col11,
  'ruinas-de-solis': col12,
  'trono-do-dragao': col13,
  'tundra-gelida': col14,
};

const cacheSets = new Map<string, Set<string>>();

function obterSet(mapaId: string): Set<string> {
  let set = cacheSets.get(mapaId);
  if (!set) {
    set = new Set<string>();
    const def = REGISTRO_COLISOES[mapaId];
    if (def?.bloqueadas) {
      for (const [x, y] of def.bloqueadas) {
        set.add(`${x},${y}`);
      }
    }
    cacheSets.set(mapaId, set);
  }
  return set;
}

export function celulaBloqueadaNoMapa(
  mapaId: string,
  celX: number,
  celY: number
): boolean {
  if (celX < 0 || celX >= 64 || celY < 0 || celY >= 40) return true;
  return obterSet(mapaId).has(`${celX},${celY}`);
}

export function obterCelulasBloqueadasMapa(
  mapaId: string
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const key of obterSet(mapaId)) {
    const [x, y] = key.split(',').map(Number);
    out.push([x, y]);
  }
  return out;
}

export function alternarCelulaBloqueadaMapa(
  mapaId: string,
  celX: number,
  celY: number,
  forcar?: boolean
): boolean {
  if (celX < 0 || celX >= 64 || celY < 0 || celY >= 40) return false;
  const set = obterSet(mapaId);
  const k = `${celX},${celY}`;
  const novo = forcar !== undefined ? forcar : !set.has(k);
  if (novo) set.add(k);
  else set.delete(k);
  return novo;
}

export function exportarColisaoMapaJson(mapaId: string): string {
  const bloqueadas = obterCelulasBloqueadasMapa(mapaId).sort(
    (a, b) => a[1] - b[1] || a[0] - b[0]
  );
  return JSON.stringify({ cols: 64, rows: 40, bloqueadas }, null, 2);
}
