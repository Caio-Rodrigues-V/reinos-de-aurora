export interface CelulaGrid {
  x: number;
  y: number;
}

interface NoAStar {
  x: number;
  y: number;
  g: number;
  f: number;
  pai: NoAStar | null;
}

const DIRECOES_8: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

/**
 * 8-directional A* pathfinding on the map cell grid.
 */
export function encontrarCaminhoAStar(
  inicioX: number,
  inicioY: number,
  destinoX: number,
  destinoY: number,
  cols: number,
  rows: number,
  maxNos = 400,
  ehBloqueada?: (celX: number, celY: number) => boolean
): CelulaGrid[] {
  const sx = Math.max(0, Math.min(cols - 1, Math.round(inicioX)));
  const sy = Math.max(0, Math.min(rows - 1, Math.round(inicioY)));
  let gx = Math.max(0, Math.min(cols - 1, Math.round(destinoX)));
  let gy = Math.max(0, Math.min(rows - 1, Math.round(destinoY)));

  if (ehBloqueada?.(gx, gy)) {
    let melhorDist = Infinity;
    let melhorX = gx;
    let melhorY = gy;
    for (let r = 1; r <= 3; r += 1) {
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
          if (ehBloqueada(cx, cy)) continue;
          const d = Math.hypot(dx, dy);
          if (d < melhorDist) {
            melhorDist = d;
            melhorX = cx;
            melhorY = cy;
          }
        }
      }
      if (melhorDist < Infinity) break;
    }
    gx = melhorX;
    gy = melhorY;
  }

  if (sx === gx && sy === gy) {
    return [];
  }

  const chave = (x: number, y: number) => y * cols + x;
  const heuristica = (x: number, y: number) =>
    Math.max(Math.abs(gx - x), Math.abs(gy - y));

  const abertos: NoAStar[] = [
    { x: sx, y: sy, g: 0, f: heuristica(sx, sy), pai: null },
  ];
  const melhorG = new Map<number, number>([[chave(sx, sy), 0]]);
  const fechados = new Set<number>();

  let explorados = 0;
  while (abertos.length > 0 && explorados < maxNos) {
    let melhorIdx = 0;
    for (let i = 1; i < abertos.length; i += 1) {
      if (abertos[i].f < abertos[melhorIdx].f) {
        melhorIdx = i;
      }
    }

    const atual = abertos.splice(melhorIdx, 1)[0];
    const atualKey = chave(atual.x, atual.y);
    if (fechados.has(atualKey)) continue;
    fechados.add(atualKey);
    explorados += 1;

    if (atual.x === gx && atual.y === gy) {
      const caminho: CelulaGrid[] = [];
      let cur: NoAStar | null = atual;
      while (cur && !(cur.x === sx && cur.y === sy)) {
        caminho.unshift({ x: cur.x, y: cur.y });
        cur = cur.pai;
      }
      return caminho;
    }

    for (const [dx, dy, custo] of DIRECOES_8) {
      const nx = atual.x + dx;
      const ny = atual.y + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (ehBloqueada?.(nx, ny)) continue;
      if (
        dx !== 0 &&
        dy !== 0 &&
        ehBloqueada &&
        (ehBloqueada(atual.x + dx, atual.y) || ehBloqueada(atual.x, atual.y + dy))
      ) {
        continue;
      }
      const nKey = chave(nx, ny);
      if (fechados.has(nKey)) continue;

      const ng = atual.g + custo;
      const prevG = melhorG.get(nKey);
      if (prevG === undefined || ng < prevG) {
        melhorG.set(nKey, ng);
        abertos.push({
          x: nx,
          y: ny,
          g: ng,
          f: ng + heuristica(nx, ny),
          pai: atual,
        });
      }
    }
  }

  return [];
}
