/**
 * contour.service
 * Contours lissés à partir de la grille : côtes et frontières de royaumes.
 * Les segments en escalier sont chaînés en lignes, lissées (Chaikin) puis
 * légèrement découpées par un bruit déterministe, pour un tracé organique.
 * Coordonnées en unités de carte (cases × CS).
 */
import { appState } from '../core/state.js';
import { fractalNoise, randomAt } from '../core/utils/math.util.js';
import { isWater } from '../models/terrain.model.js';
import { terrainUnderUnknownLands } from './unknown-lands/known-terrain.js';

/** Force des découpes d'une côte ordinaire, en cases : de combien le trait s'écarte au plus de la grille. */
const COAST_ROUGHNESS = 0.16;
/** Le long d'une plage, la côte est presque lisse. */
const BEACH_ROUGHNESS_FACTOR = 0.6;
/** Au pied des collines, des montagnes ou d'un volcan, la côte est rocheuse et plus déchiquetée. */
const ROCKY_ROUGHNESS_FACTOR = 2.2;
/** Ailleurs, un passage calme garde ce peu de découpes. */
const CALM_ROUGHNESS_FACTOR = 0.75;
/** Longueur d'un passage calme ou découpé, en pixels de carte : plus grand, des passages plus longs. */
const COAST_STRETCH_PIXELS = 220;
/** Contraste des passages : plus grand, la côte passe plus franchement du calme au découpé. */
const COAST_STRETCH_CONTRAST = 6;
const SEED_COAST_STRETCH = 18;
/** Force des découpes d'une frontière de royaume, en cases. */
const REALM_BORDER_ROUGHNESS = 0.12;
/** Lettre de la plage (enregistrée dans les cartes). */
const BEACH = 'b';
/** Terrains de relief qui font une côte rocheuse : collines, montagnes, pics, volcan, canyon. */
const ROCKY_COAST_TERRAINS = ['h', 'm', 'a', 'v', 'k'];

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

/** Lissage de Chaikin (deux passes) : les marches de la grille deviennent une courbe. */
function smoothSteps(line: Line): number[][] {
  let points = line.pts;
  for (let pass = 0; pass < 2; pass++) {
    const smoothed: number[][] = [],
      count = points.length;
    if (count < 3) break;
    for (let i = 0; i < (line.closed ? count : count - 1); i++) {
      const start = points[i],
        end = points[(i + 1) % count];
      if (!line.closed && i === 0) smoothed.push(start);
      smoothed.push(
        [start[0] * 0.75 + end[0] * 0.25, start[1] * 0.75 + end[1] * 0.25],
        [start[0] * 0.25 + end[0] * 0.75, start[1] * 0.25 + end[1] * 0.75],
      );
      if (!line.closed && i === count - 2) smoothed.push(end);
    }
    points = smoothed;
  }
  return points;
}

/**
 * Petites découpes : un point décalé au milieu de chaque segment, d'un bruit stable selon la position.
 * `roughnessAt` donne la force des découpes en un point (en cases) : la ligne peut être lisse par endroits.
 */
function cutRoughEdges(
  points: number[][],
  closed: boolean,
  roughnessAt: (x: number, y: number) => number,
  seed: number,
) {
  const count = points.length,
    cutPoints: number[][] = [];
  for (let i = 0; i < count; i++) {
    const start = points[i],
      end = points[(i + 1) % count];
    cutPoints.push(start);
    if (!closed && i === count - 1) break;
    const middleX = (start[0] + end[0]) / 2,
      middleY = (start[1] + end[1]) / 2,
      roughness = roughnessAt(middleX, middleY);
    if (roughness <= 0) continue;
    const dx = end[0] - start[0],
      dy = end[1] - start[1],
      length = Math.hypot(dx, dy) || 1,
      // bruit à deux échelles, accroché à la position : identique d'un rendu à l'autre
      offset =
        (randomAt(Math.round(middleX * 4), Math.round(middleY * 4), seed) - 0.5) * 2 +
        (randomAt(Math.round(middleX), Math.round(middleY), seed + 1) - 0.5);
    cutPoints.push([middleX - (dy / length) * offset * roughness, middleY + (dx / length) * offset * roughness]);
  }
  return cutPoints;
}

/** Ligne organique : lissée, puis découpée selon `roughnessAt`. */
function organic(line: Line, roughnessAt: (x: number, y: number) => number, seed: number): Line {
  return { pts: cutRoughEdges(smoothSteps(line), line.closed, roughnessAt, seed), closed: line.closed };
}

/**
 * Force des découpes de la côte au point (x, y), en cases : presque lisse le long d'une plage,
 * déchiquetée au pied du relief, et ailleurs tantôt calme, tantôt découpée selon un bruit à grande échelle.
 */
function coastRoughness(cells: string[], width: number, height: number, cellSize: number, x: number, y: number) {
  let beach = false,
    rocky = false;
  for (const cellY of [Math.floor(y - 0.5), Math.floor(y + 0.5)])
    for (const cellX of [Math.floor(x - 0.5), Math.floor(x + 0.5)]) {
      if (cellX < 0 || cellY < 0 || cellX >= width || cellY >= height) continue;
      const terrain = cells[cellY * width + cellX];
      if (terrain === BEACH) beach = true;
      if (ROCKY_COAST_TERRAINS.includes(terrain)) rocky = true;
    }
  if (beach) return COAST_ROUGHNESS * BEACH_ROUGHNESS_FACTOR;
  if (rocky) return COAST_ROUGHNESS * ROCKY_ROUGHNESS_FACTOR;
  const stretch = fractalNoise(
    (x * cellSize) / COAST_STRETCH_PIXELS,
    (y * cellSize) / COAST_STRETCH_PIXELS,
    SEED_COAST_STRETCH,
  );
  const ruggedness = Math.min(1, Math.max(0, (stretch - 0.5) * COAST_STRETCH_CONTRAST + 0.5));
  return COAST_ROUGHNESS * (CALM_ROUGHNESS_FACTOR + (ROCKY_ROUGHNESS_FACTOR - CALM_ROUGHNESS_FACTOR) * ruggedness);
}

let coastCache: { key: string; lines: Line[] } | null = null;

/** Empreinte de la dernière forme des côtes calculée (pour les caches qui en dépendent). */
export const coastKey = () => (coastCache ? coastCache.key : '');

/** Côtes lissées de toute la carte (l'extérieur de la carte compte comme de l'eau). */
export function coastLines(): Line[] {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    // la côte se perd sous le parchemin des terres inconnues, au lieu d'en faire le tour
    C = terrainUnderUnknownLands(appState.currentMap.cells, W),
    CS = appState.cellSize;
  let key = W + 'x' + H + ':' + CS + ':';
  // empreinte légère de la répartition terre / eau
  let h1 = 0;
  for (let i = 0; i < W * H; i++) h1 = (Math.imul(h1, 31) + (isWater(C[i]) ? 1 : 2)) | 0;
  key += h1;
  if (coastCache && coastCache.key === key) return coastCache.lines;
  const L = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : isWater(C[y * W + x]) ? 0 : 1);
  const segs: Seg[] = [];
  for (let y = -1; y < H; y++)
    for (let x = -1; x < W; x++) {
      const k = L(x, y) * 8 + L(x + 1, y) * 4 + L(x + 1, y + 1) * 2 + L(x, y + 1);
      if (!k || k === 15) continue;
      const N = [x + 1, y + 0.5],
        E = [x + 1.5, y + 1],
        S = [x + 1, y + 1.5],
        Wp = [x + 0.5, y + 1];
      const T = {
        1: [[Wp, S]],
        2: [[S, E]],
        3: [[Wp, E]],
        4: [[N, E]],
        5: [
          [Wp, N],
          [S, E],
        ],
        6: [[N, S]],
        7: [[Wp, N]],
        8: [[Wp, N]],
        9: [[N, S]],
        10: [
          [N, E],
          [Wp, S],
        ],
        11: [[N, E]],
        12: [[Wp, E]],
        13: [[S, E]],
        14: [[Wp, S]],
      }[k];
      for (const s of T) segs.push(s as Seg);
    }
  const lines = chain(segs).map((l) => {
    const o = organic(l, (x, y) => coastRoughness(C, W, H, CS, x, y), 17);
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
      if (r !== null && r !== a)
        segs.push([
          [x + 1, y],
          [x + 1, y + 1],
        ]);
      if (d !== null && d !== a)
        segs.push([
          [x, y + 1],
          [x + 1, y + 1],
        ]);
    }
  return chain(segs).map((l) => {
    const o = organic(l, () => REALM_BORDER_ROUGHNESS, 29);
    o.pts = o.pts.map(([x, y]) => [x * CS, y * CS]);
    return o;
  });
}
