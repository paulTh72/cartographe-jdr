/**
 * natural-lines
 * Les frontières naturelles de la carte : fleuves et crêtes de montagnes, reportés sur les arêtes de la grille.
 * Chaque arête reçoit un « effort » : plus il est faible, plus une frontière aime y passer.
 */
import { appState } from '../../core/state.js';
import type { MapPath } from '../../models/map.model.js';
import { edgeBetween, neighborNodes } from './realm-lattice.js';
import type { RealmGrid } from './realm-lattice.js';

/** Effort en terrain ordinaire. Les autres se lisent par rapport à lui : 20 = cinq fois plus facile. */
export const PLAIN_EFFORT = 100;
/** Le long d'un fleuve : la frontière accepte un détour pour le suivre. */
const RIVER_EFFORT = 20;
/** Sur la ligne de crête, puis ailleurs dans la montagne. */
const CREST_EFFORT = 35;
const MOUNTAIN_EFFORT = 75;
/** Montagnes, pics enneigés et volcans (lettres enregistrées dans les cartes). */
const MOUNTAIN_TERRAINS = ['m', 'a', 'v'];
/** Une montagne plus étroite n'a pas de crête : sa profondeur, en cases, est trop faible. */
const MIN_CREST_DEPTH = 2;
/** Un fleuve est suivi point par point, à ce pas (en cases), pour ne sauter aucune arête. */
const RIVER_STEP = 0.25;

/** Les frontières naturelles de la carte. */
export interface NaturalLines {
  /** Effort de chaque arête. */
  effort: Uint8Array;
  /** 1 sur les arêtes suivies par un fleuve. */
  river: Uint8Array;
  /** 1 sur les nœuds touchés par un fleuve ou une crête : les points s'y accrochent. */
  attractive: Uint8Array;
}

let naturalLinesCache: { key: string; lines: NaturalLines } | null = null;

const currentRivers = (): MapPath[] => appState.currentMap.paths.filter((path) => path.t === 'riviere');

/** Empreinte légère des montagnes et des fleuves : on ne recalcule que s'ils ont changé. */
function naturalLinesKey(grid: RealmGrid): string {
  let hash = 0;
  for (const terrain of grid.cells) hash = (Math.imul(hash, 31) + (MOUNTAIN_TERRAINS.includes(terrain) ? 2 : 1)) | 0;
  for (const river of currentRivers())
    for (const [x, y] of river.pts) hash = (Math.imul(hash, 31) + Math.round(x * 8 + y * 8191)) | 0;
  return [appState.currentMap.id, grid.width, grid.height, grid.cellSize, hash].join(':');
}

/** Les frontières naturelles de la carte ouverte. */
export function naturalLines(grid: RealmGrid): NaturalLines {
  const key = naturalLinesKey(grid);
  if (naturalLinesCache && naturalLinesCache.key === key) return naturalLinesCache.lines;
  const lines: NaturalLines = {
    effort: new Uint8Array(grid.nodeCount * 2).fill(PLAIN_EFFORT),
    river: new Uint8Array(grid.nodeCount * 2),
    attractive: new Uint8Array(grid.nodeCount),
  };
  markMountains(grid, lines);
  for (const river of currentRivers()) markRiver(grid, lines, river.pts);
  naturalLinesCache = { key, lines };
  return lines;
}

/** Passe un fleuve sur la grille : ses arêtes deviennent les plus faciles à suivre. */
function markRiver(grid: RealmGrid, lines: NaturalLines, points: number[][]) {
  let previous = -1;
  const visit = (node: number) => {
    if (previous >= 0 && node !== previous) {
      const edge = edgeBetween(previous, node);
      lines.effort[edge] = RIVER_EFFORT;
      lines.river[edge] = 1;
    }
    lines.attractive[node] = 1;
    previous = node;
  };
  for (let i = 0; i < points.length - 1; i++) {
    const [startX, startY] = points[i].map((coordinate) => coordinate / grid.cellSize),
      [endX, endY] = points[i + 1].map((coordinate) => coordinate / grid.cellSize),
      stepCount = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / RIVER_STEP));
    for (let step = 0; step <= stepCount; step++) {
      const x = Math.round(startX + ((endX - startX) * step) / stepCount),
        y = Math.round(startY + ((endY - startY) * step) / stepCount);
      if (x < 0 || y < 0 || x > grid.width || y > grid.height) {
        previous = -1;
        continue;
      }
      // passage en diagonale : on ajoute le coin, une arête ne relie que deux nœuds côte à côte
      const previousRow = Math.floor(previous / grid.nodesPerRow);
      if (previous >= 0 && previousRow !== y && previous % grid.nodesPerRow !== x)
        visit(previousRow * grid.nodesPerRow + x);
      visit(y * grid.nodesPerRow + x);
    }
  }
}

/** Rend les montagnes plus faciles à suivre, surtout sur leur ligne de crête (là où on est le plus loin des plaines). */
function markMountains(grid: RealmGrid, lines: NaturalLines) {
  const depth = mountainDepth(grid);
  const isCrest = (node: number) =>
    depth[node] >= MIN_CREST_DEPTH && neighborNodes(grid, node).every((neighbor) => depth[neighbor] <= depth[node]);
  for (let node = 0; node < grid.nodeCount; node++) {
    if (!depth[node]) continue;
    const crest = isCrest(node);
    if (crest) lines.attractive[node] = 1;
    for (const neighbor of neighborNodes(grid, node)) {
      if (!depth[neighbor]) continue;
      const edge = edgeBetween(node, neighbor);
      if (lines.effort[edge] > MOUNTAIN_EFFORT) lines.effort[edge] = MOUNTAIN_EFFORT;
      if (crest && isCrest(neighbor)) lines.effort[edge] = CREST_EFFORT;
    }
  }
}

/** Pour chaque nœud, sa distance au bord du massif en cases (0 hors des montagnes et sur leur bord). */
function mountainDepth(grid: RealmGrid): Int16Array {
  const depth = new Int16Array(grid.nodeCount).fill(-1),
    queue: number[] = [];
  const isMountainAt = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < grid.width && y < grid.height && MOUNTAIN_TERRAINS.includes(grid.cells[y * grid.width + x]);
  for (let node = 0; node < grid.nodeCount; node++) {
    const x = node % grid.nodesPerRow,
      y = Math.floor(node / grid.nodesPerRow);
    if (isMountainAt(x, y) && isMountainAt(x - 1, y) && isMountainAt(x, y - 1) && isMountainAt(x - 1, y - 1)) continue;
    depth[node] = 0;
    queue.push(node);
  }
  for (let i = 0; i < queue.length; i++)
    for (const neighbor of neighborNodes(grid, queue[i]))
      if (depth[neighbor] < 0) {
        depth[neighbor] = depth[queue[i]] + 1;
        queue.push(neighbor);
      }
  return depth;
}
