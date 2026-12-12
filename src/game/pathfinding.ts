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
  maxNos = 400
): CelulaGrid[] {
  const sx = Math.max(0, Math.min(cols - 1, Math.round(inicioX)));
  const sy = Math.max(0, Math.min(rows - 1, Math.round(inicioY)));
  const gx = Math.max(0, Math.min(cols - 1, Math.round(destinoX)));
  const gy = Math.max(0, Math.min(rows - 1, Math.round(destinoY)));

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
