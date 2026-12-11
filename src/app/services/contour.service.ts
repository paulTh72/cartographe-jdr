/**
 * contour.service
 * Contours lissés à partir de la grille : côtes, bord des eaux côtières et frontières de royaumes.
 * Les segments en escalier sont chaînés en lignes, lissées (Chaikin) puis
 * légèrement découpées par un bruit déterministe, pour un tracé organique.
 * Coordonnées en unités de carte (cases × CS).
 */
import { appState } from '../core/state.js';
import { randomAt } from '../core/utils/math.util.js';
import { isWater } from '../models/terrain.model.js';

interface Line {
  pts: number[][];
  closed: boolean;
}

type Seg = [number[], number[]];

/** Chaîne des segments (extrémités communes) en lignes ouvertes ou fermées. */
function chain(segs: Seg[]): Line[] {
  const key = (p: number[]) => p[0] + ',' + p[1];
  const adj = new Map<string, number[]>();
  segs.forEach((s, i) => {
    for (const p of s) {
      const k = key(p);
      if (!adj.has(k)) adj.set(k, []);
      adj.get(k).push(i);
    }
  });
  const used = new Uint8Array(segs.length),
    out: Line[] = [];
  const walk = (start: number[], si: number) => {
    const pts = [start];
    let cur = start,
      s = si;
    for (;;) {
      used[s] = 1;
      const [a, b] = segs[s],
        nxt = key(a) === key(cur) ? b : a;
      pts.push(nxt);
      cur = nxt;
      const cand = (adj.get(key(cur)) || []).find((j) => !used[j]);
      if (cand === undefined) break;
      s = cand;
    }
    return pts;
  };
  // d'abord les lignes ouvertes (extrémité de degré 1), puis les boucles
  for (const [k, list] of adj)
    if (list.length === 1 && !used[list[0]]) {
      const [x, y] = k.split(',').map(Number);
      out.push({ pts: walk([x, y], list[0]), closed: false });
    }
  for (let i = 0; i < segs.length; i++)
    if (!used[i]) {
      const pts = walk(segs[i][0], i);
      const closed = key(pts[0]) === key(pts[pts.length - 1]);
      if (closed) pts.pop();
      out.push({ pts, closed });
    }
  return out;
}

/** Lissage de Chaikin, puis petites découpes (bruit stable selon la position). */
function organic(L: Line, rough: number, seed: number): Line {
  let P = L.pts;
  for (let it = 0; it < 2; it++) {
    const Q: number[][] = [],
      n = P.length;
    if (n < 3) break;
    for (let i = 0; i < (L.closed ? n : n - 1); i++) {
      const a = P[i],
        b = P[(i + 1) % n];
      if (!L.closed && i === 0) Q.push(a);
      Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      if (!L.closed && i === n - 2) Q.push(b);
    }
    P = Q;
  }
  if (rough > 0) {
    const n = P.length,
      R: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n];
      R.push(a);
      if (!L.closed && i === n - 1) break;
      const mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2,
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy) || 1,
        // bruit à deux échelles, accroché à la position : identique d'un rendu à l'autre
        k = (randomAt(Math.round(mx * 4), Math.round(my * 4), seed) - 0.5) * 2 + (randomAt(Math.round(mx), Math.round(my), seed + 1) - 0.5);
      R.push([mx - (dy / len) * k * rough, my + (dx / len) * k * rough]);
    }
    P = R;
  }
  return { pts: P, closed: L.closed };
}

/**
 * Côtés de la cellule de marche des carrés reliés par un segment, selon ses quatre coins
 * (haut-gauche × 8 + haut-droit × 4 + bas-droit × 2 + bas-gauche). N, E, S, O : milieu de chaque côté.
 */
const MARCHING_SQUARES_EDGES: Record<number, string[][]> = {
  1: [['O', 'S']],
  2: [['S', 'E']],
  3: [['O', 'E']],
  4: [['N', 'E']],
  5: [
    ['O', 'N'],
    ['S', 'E'],
  ],
  6: [['N', 'S']],
  7: [['O', 'N']],
  8: [['O', 'N']],
  9: [['N', 'S']],
  10: [
    ['N', 'E'],
    ['O', 'S'],
  ],
  11: [['N', 'E']],
  12: [['O', 'E']],
  13: [['S', 'E']],
  14: [['O', 'S']],
};

/**
 * Segments en escalier (marche des carrés) qui séparent les cases où `inside` vaut 1
 * de celles où il vaut 0, sur une grille de W × H cases.
 */
function gridContourSegments(inside: (x: number, y: number) => number, W: number, H: number): Seg[] {
  const segs: Seg[] = [];
  for (let y = -1; y < H; y++)
    for (let x = -1; x < W; x++) {
      const corners = inside(x, y) * 8 + inside(x + 1, y) * 4 + inside(x + 1, y + 1) * 2 + inside(x, y + 1);
      if (!corners || corners === 15) continue;
      const edgeMiddles = {
        N: [x + 1, y + 0.5],
        E: [x + 1.5, y + 1],
        S: [x + 1, y + 1.5],
        O: [x + 0.5, y + 1],
      };
      for (const [from, to] of MARCHING_SQUARES_EDGES[corners]) segs.push([edgeMiddles[from], edgeMiddles[to]]);
    }
  return segs;
}

let coastCache: { key: string; lines: Line[] } | null = null;

/** Empreinte de la dernière forme des côtes calculée (pour les caches qui en dépendent). */
export const coastKey = () => (coastCache ? coastCache.key : '');

/** Côtes lissées de toute la carte (l'extérieur de la carte compte comme de l'eau). */
export function coastLines(): Line[] {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    CS = appState.cellSize;
  let key = W + 'x' + H + ':' + CS + ':';
  // empreinte légère de la répartition terre / eau
  let h1 = 0;
  for (let i = 0; i < W * H; i++) h1 = (Math.imul(h1, 31) + (isWater(C[i]) ? 1 : 2)) | 0;
  key += h1;
  if (coastCache && coastCache.key === key) return coastCache.lines;
  const L = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : isWater(C[y * W + x]) ? 0 : 1);
  const segs = gridContourSegments(L, W, H);
  const lines = chain(segs).map((l) => {
    const o = organic(l, 0.16, 17);
    o.pts = o.pts.map(([x, y]) => [x * CS, y * CS]);
    return o;
  });
  coastCache = { key, lines };
  return lines;
}

/** Trace les lignes dans le chemin courant. */
export function tracePath(c, lines: Line[]) {
  for (const l of lines) {
    if (l.pts.length < 2) continue;
    c.moveTo(l.pts[0][0], l.pts[0][1]);
    for (let i = 1; i < l.pts.length; i++) c.lineTo(l.pts[i][0], l.pts[i][1]);
    if (l.closed) c.closePath();
  }
}

/** Frontières lissées entre royaumes (sur la terre ferme seulement). */
export function realmLines(): Line[] {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    R = appState.currentMap.realm,
    CS = appState.cellSize;
  if (!R) return [];
  const code = (x, y) => (x < 0 || y < 0 || x >= W || y >= H || isWater(C[y * W + x]) ? null : R[y * W + x]);
  const segs: Seg[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const a = code(x, y);
      if (a === null) continue;
      const r = code(x + 1, y),
        d = code(x, y + 1);
      if (r !== null && r !== a) segs.push([
        [x + 1, y],
        [x + 1, y + 1],
      ]);
      if (d !== null && d !== a) segs.push([
        [x, y + 1],
        [x + 1, y + 1],
      ]);
    }
  return chain(segs).map((l) => {
    const o = organic(l, 0.12, 29);
    o.pts = o.pts.map(([x, y]) => [x * CS, y * CS]);
    return o;
  });
}

/** Lettre des eaux côtières (valeur enregistrée dans les cartes). */
const SHALLOW_WATER = 'e';
/** Découpe du bord des eaux côtières : plus faible que celle des côtes, un fond marin est plus doux. */
const SHALLOW_WATER_ROUGHNESS = 0.1;
/** Graine du bruit de ce bord, distincte de celle des côtes pour ne pas les rendre parallèles. */
const SHALLOW_WATER_SEED = 29;

let shallowWaterCache: { key: string; lines: Line[] } | null = null;

/**
 * Bord lissé des eaux côtières, du côté du large : lignes fermées autour des terres et de leurs
 * eaux côtières (l'extérieur de la carte compte comme le large). À remplir en pair-impair.
 */
export function shallowWaterLines(): Line[] {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    cells = appState.currentMap.cells,
    cellSize = appState.cellSize;
  const isShallowOrLand = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    const terrain = cells[y * W + x];
    return terrain === SHALLOW_WATER || !isWater(terrain) ? 1 : 0;
  };
  let footprint = 0;
  for (let i = 0; i < W * H; i++) footprint = (Math.imul(footprint, 31) + isShallowOrLand(i % W, (i / W) | 0) + 1) | 0;
  const key = W + 'x' + H + ':' + cellSize + ':' + footprint;
  if (shallowWaterCache && shallowWaterCache.key === key) return shallowWaterCache.lines;
  const lines = chain(gridContourSegments(isShallowOrLand, W, H)).map((line) => {
    const smoothed = organic(line, SHALLOW_WATER_ROUGHNESS, SHALLOW_WATER_SEED);
    smoothed.pts = smoothed.pts.map(([x, y]) => [x * cellSize, y * cellSize]);
    return smoothed;
  });
  shallowWaterCache = { key, lines };
  return lines;
}
